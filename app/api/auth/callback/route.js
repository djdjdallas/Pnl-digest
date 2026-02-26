import { NextResponse } from "next/server";
import { verifyHmac, shopifyGraphQL } from "@/lib/shopify";
import { supabase } from "@/lib/supabase";

const SHOP_QUERY = `
  query {
    shop {
      name
      email
      ianaTimezone
    }
  }
`;

const WEBHOOK_CREATE_MUTATION = `
  mutation webhookSubscriptionCreate($topic: WebhookSubscriptionTopic!, $webhookSubscription: WebhookSubscriptionInput!) {
    webhookSubscriptionCreate(topic: $topic, webhookSubscription: $webhookSubscription) {
      webhookSubscription {
        id
      }
      userErrors {
        field
        message
      }
    }
  }
`;

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const shop = searchParams.get("shop");
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const hmac = searchParams.get("hmac");

  // Validate state/nonce
  const nonceCookie = request.cookies.get("shopify_nonce");
  if (!nonceCookie || nonceCookie.value !== state) {
    return NextResponse.json({ error: "Invalid state parameter" }, { status: 403 });
  }

  // Validate HMAC
  const queryObj = {};
  for (const [key, value] of searchParams.entries()) {
    queryObj[key] = value;
  }

  try {
    const isValid = verifyHmac(queryObj, process.env.SHOPIFY_API_SECRET);
    if (!isValid) {
      return NextResponse.json({ error: "Invalid HMAC" }, { status: 403 });
    }
  } catch {
    return NextResponse.json({ error: "HMAC verification failed" }, { status: 403 });
  }

  // Exchange code for access token
  const tokenResponse = await fetch(
    `https://${shop}/admin/oauth/access_token`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: process.env.SHOPIFY_API_KEY,
        client_secret: process.env.SHOPIFY_API_SECRET,
        code,
      }),
    }
  );

  if (!tokenResponse.ok) {
    const text = await tokenResponse.text();
    return NextResponse.json(
      { error: `Token exchange failed: ${text}` },
      { status: 500 }
    );
  }

  const { access_token } = await tokenResponse.json();

  // Fetch shop info via GraphQL
  const shopData = await shopifyGraphQL(shop, access_token, SHOP_QUERY);

  // Upsert shop record in Supabase
  const { error: upsertError } = await supabase
    .from("shops")
    .upsert(
      {
        shop_domain: shop,
        access_token,
        shop_name: shopData.shop.name,
        shop_email: shopData.shop.email,
        timezone: shopData.shop.ianaTimezone,
        is_active: true,
      },
      { onConflict: "shop_domain" }
    );

  if (upsertError) {
    console.error("Supabase upsert error:", upsertError);
    return NextResponse.json(
      { error: "Failed to save shop data" },
      { status: 500 }
    );
  }

  // Register GDPR webhooks
  const appUrl = process.env.APP_URL;
  const webhookTopics = [
    { topic: "CUSTOMERS_REDACT", path: "/api/webhooks/customers/redact" },
    { topic: "SHOP_REDACT", path: "/api/webhooks/shop/redact" },
    { topic: "CUSTOMERS_DATA_REQUEST", path: "/api/webhooks/customers/data_request" },
  ];

  for (const { topic, path } of webhookTopics) {
    try {
      await shopifyGraphQL(shop, access_token, WEBHOOK_CREATE_MUTATION, {
        topic,
        webhookSubscription: {
          callbackUrl: `${appUrl}${path}`,
          format: "JSON",
        },
      });
    } catch (err) {
      console.error(`Failed to register webhook ${topic}:`, err.message);
    }
  }

  // Clear nonce cookie and redirect to onboarding
  const response = NextResponse.redirect(
    `${process.env.APP_URL}/onboarding?shop=${encodeURIComponent(shop)}`
  );
  response.cookies.delete("shopify_nonce");

  return response;
}
