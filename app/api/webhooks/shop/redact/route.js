import { NextResponse } from "next/server";
import { verifyWebhookHmac } from "@/lib/shopify";
import { supabase } from "@/lib/supabase";

export async function POST(request) {
  const body = await request.text();
  const hmacHeader = request.headers.get("x-shopify-hmac-sha256");

  if (!hmacHeader) {
    return NextResponse.json({ error: "Missing HMAC header" }, { status: 401 });
  }

  try {
    const isValid = verifyWebhookHmac(body, hmacHeader, process.env.SHOPIFY_API_SECRET);
    if (!isValid) {
      return NextResponse.json({ error: "Invalid HMAC" }, { status: 401 });
    }
  } catch {
    return NextResponse.json({ error: "HMAC verification failed" }, { status: 401 });
  }

  const payload = JSON.parse(body);

  // Log the GDPR request
  await supabase.from("gdpr_requests").insert({
    shop_domain: payload.shop_domain,
    type: "shop/redact",
    payload,
  });

  // Deactivate the shop
  await supabase
    .from("shops")
    .update({ is_active: false })
    .eq("shop_domain", payload.shop_domain);

  return NextResponse.json({ success: true }, { status: 200 });
}
