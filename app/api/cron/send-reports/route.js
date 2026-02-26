import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { generateReport } from "@/lib/generate-report";
import { sendEmailReport } from "@/lib/send-email";
import { sendSlackReport } from "@/lib/slack";

export async function GET(request) {
  // Validate cron secret
  const authHeader = request.headers.get("authorization");
  const expectedToken = `Bearer ${process.env.CRON_SECRET}`;

  if (!authHeader || authHeader !== expectedToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Fetch all active shops
  const { data: shops, error } = await supabase
    .from("shops")
    .select("*")
    .eq("is_active", true);

  if (error) {
    console.error("Failed to fetch shops:", error);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }

  if (!shops || shops.length === 0) {
    return NextResponse.json({ processed: 0, sent: 0 });
  }

  const currentUtcHour = new Date().getUTCHours();
  let processed = 0;
  let sent = 0;

  const results = await Promise.allSettled(
    shops.map(async (shop) => {
      try {
        // Parse delivery_time and timezone to check if it's time to send
        const deliveryHour = parseInt(shop.delivery_time.split(":")[0], 10);
        const timezone = shop.timezone || "UTC";

        // Convert the shop's delivery hour to UTC
        const shopDeliveryUtcHour = getUtcHourForLocalHour(deliveryHour, timezone);

        if (shopDeliveryUtcHour !== currentUtcHour) {
          return { shop: shop.shop_domain, status: "skipped", reason: "not time" };
        }

        processed++;

        // Calculate today's date in the shop's timezone for the snapshot check
        const now = new Date();
        const shopNow = new Date(
          now.toLocaleString("en-US", { timeZone: timezone })
        );
        const todayDate = `${shopNow.getFullYear()}-${String(shopNow.getMonth() + 1).padStart(2, "0")}-${String(shopNow.getDate()).padStart(2, "0")}`;

        // Check if already sent today
        const { data: existingSnapshot } = await supabase
          .from("daily_snapshots")
          .select("sent_at")
          .eq("shop_id", shop.id)
          .eq("date", todayDate)
          .single();

        if (existingSnapshot?.sent_at) {
          return { shop: shop.shop_domain, status: "skipped", reason: "already sent" };
        }

        // Generate and send report
        const report = await generateReport(shop.id);

        if (shop.delivery_method === "slack" && shop.slack_webhook_url) {
          await sendSlackReport(shop.slack_webhook_url, report);
        } else if (shop.delivery_method === "email" && shop.report_email) {
          await sendEmailReport(shop.report_email, report);
        } else {
          return { shop: shop.shop_domain, status: "skipped", reason: "no delivery method" };
        }

        // Mark as sent
        await supabase
          .from("daily_snapshots")
          .update({ sent_at: new Date().toISOString() })
          .eq("shop_id", shop.id)
          .eq("date", report.dateStr);

        sent++;
        return { shop: shop.shop_domain, status: "sent" };
      } catch (err) {
        console.error(`Error processing ${shop.shop_domain}:`, err);
        return { shop: shop.shop_domain, status: "error", error: err.message };
      }
    })
  );

  console.log("Cron results:", JSON.stringify(results.map((r) => r.value || r.reason)));

  return NextResponse.json({ processed, sent });
}

/**
 * Convert a local hour (0-23) in a given timezone to the current UTC hour equivalent.
 */
function getUtcHourForLocalHour(localHour, timezone) {
  // Create a date at today's local hour in the target timezone
  const now = new Date();
  const localNow = new Date(
    now.toLocaleString("en-US", { timeZone: timezone })
  );
  const utcNow = now;

  // Offset in hours
  const offsetMs = localNow.getTime() - utcNow.getTime();
  const offsetHours = Math.round(offsetMs / (1000 * 60 * 60));

  let utcHour = localHour - offsetHours;
  if (utcHour < 0) utcHour += 24;
  if (utcHour >= 24) utcHour -= 24;

  return utcHour;
}
