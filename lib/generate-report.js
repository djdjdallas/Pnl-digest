import { supabase } from "./supabase";
import { shopifyGraphQL } from "./shopify";
import { format, subDays } from "date-fns";
import { toZonedTime } from "date-fns-tz";

const ORDERS_QUERY = `
  query GetOrdersByDate($query: String!, $after: String) {
    orders(first: 250, query: $query, after: $after) {
      edges {
        node {
          id
          totalPriceSet {
            shopMoney {
              amount
              currencyCode
            }
          }
          financialStatus
          createdAt
        }
      }
      pageInfo {
        hasNextPage
        endCursor
      }
    }
  }
`;

/**
 * Generate a daily P&L report for a shop.
 * @param {string} shopId - UUID of the shop
 * @returns {object} Report data
 */
export async function generateReport(shopId) {
  // Look up shop record
  const { data: shop, error: shopError } = await supabase
    .from("shops")
    .select("*")
    .eq("id", shopId)
    .single();

  if (shopError || !shop) {
    throw new Error(`Shop not found: ${shopId}`);
  }

  const timezone = shop.timezone || "UTC";

  // Calculate "yesterday" in the shop's local timezone
  const nowInShopTz = toZonedTime(new Date(), timezone);
  const yesterdayInShopTz = subDays(nowInShopTz, 1);

  const year = yesterdayInShopTz.getFullYear();
  const month = String(yesterdayInShopTz.getMonth() + 1).padStart(2, "0");
  const day = String(yesterdayInShopTz.getDate()).padStart(2, "0");
  const dateStr = `${year}-${month}-${day}`;

  const startUTC = `${dateStr}T00:00:00${getTimezoneOffset(timezone, yesterdayInShopTz)}`;
  const endUTC = `${dateStr}T23:59:59${getTimezoneOffset(timezone, yesterdayInShopTz)}`;

  // Query Shopify GraphQL for all paid orders from yesterday, with pagination
  const queryStr = `created_at:>=${startUTC} created_at:<=${endUTC} financial_status:paid`;

  let allOrders = [];
  let hasNextPage = true;
  let cursor = null;

  while (hasNextPage) {
    const variables = { query: queryStr };
    if (cursor) {
      variables.after = cursor;
    }

    const data = await shopifyGraphQL(
      shop.shop_domain,
      shop.access_token,
      ORDERS_QUERY,
      variables
    );

    const orders = data.orders.edges.map((edge) => edge.node);
    allOrders = allOrders.concat(orders);

    hasNextPage = data.orders.pageInfo.hasNextPage;
    cursor = data.orders.pageInfo.endCursor;
  }

  // Calculate revenue and order count
  const revenue = allOrders.reduce((sum, order) => {
    return sum + parseFloat(order.totalPriceSet.shopMoney.amount);
  }, 0);

  const orders = allOrders.length;

  // V1: gross_profit = revenue, ad_spend = 0
  const adSpend = 0;
  const grossProfit = revenue;

  // Fetch last week comparison (same weekday, 7 days ago)
  const lastWeekDate = format(subDays(yesterdayInShopTz, 7), "yyyy-MM-dd");

  const { data: lastWeekSnapshot } = await supabase
    .from("daily_snapshots")
    .select("revenue, orders")
    .eq("shop_id", shopId)
    .eq("date", lastWeekDate)
    .single();

  let revenueVsLastWeek = null;
  let ordersVsLastWeek = null;

  if (lastWeekSnapshot && lastWeekSnapshot.revenue > 0) {
    revenueVsLastWeek =
      ((revenue - lastWeekSnapshot.revenue) / lastWeekSnapshot.revenue) * 100;
  }

  if (lastWeekSnapshot && lastWeekSnapshot.orders > 0) {
    ordersVsLastWeek =
      ((orders - lastWeekSnapshot.orders) / lastWeekSnapshot.orders) * 100;
  }

  // Upsert into daily_snapshots
  const { error: snapshotError } = await supabase
    .from("daily_snapshots")
    .upsert(
      {
        shop_id: shopId,
        date: dateStr,
        revenue: revenue.toFixed(2),
        orders,
        ad_spend: adSpend.toFixed(2),
        gross_profit: grossProfit.toFixed(2),
      },
      { onConflict: "shop_id,date" }
    );

  if (snapshotError) {
    console.error("Failed to upsert snapshot:", snapshotError);
  }

  // Format date for display
  const displayDate = format(yesterdayInShopTz, "EEEE, MMMM d");

  return {
    date: displayDate,
    dateStr,
    shopId,
    shopName: shop.shop_name || shop.shop_domain,
    shopDomain: shop.shop_domain,
    accessToken: shop.access_token,
    revenue: Math.round(revenue * 100) / 100,
    orders,
    grossProfit: Math.round(grossProfit * 100) / 100,
    adSpend: Math.round(adSpend * 100) / 100,
    revenueVsLastWeek: revenueVsLastWeek !== null ? Math.round(revenueVsLastWeek * 10) / 10 : null,
    ordersVsLastWeek: ordersVsLastWeek !== null ? Math.round(ordersVsLastWeek * 10) / 10 : null,
  };
}

/**
 * Get timezone offset string for a given timezone and date.
 */
function getTimezoneOffset(timezone, date) {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    timeZoneName: "longOffset",
  });

  const parts = formatter.formatToParts(date);
  const offsetPart = parts.find((p) => p.type === "timeZoneName");

  if (!offsetPart || offsetPart.value === "GMT") {
    return "+00:00";
  }

  // Format is like "GMT-05:00" or "GMT+05:30"
  return offsetPart.value.replace("GMT", "");
}
