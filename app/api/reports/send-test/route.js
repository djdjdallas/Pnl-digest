import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { generateReport } from "@/lib/generate-report";
import { sendEmailReport } from "@/lib/send-email";
import { sendSlackReport } from "@/lib/slack";

export async function POST(request) {
  const { searchParams } = new URL(request.url);
  const shopDomain = searchParams.get("shop");

  if (!shopDomain) {
    return NextResponse.json({ error: "Missing shop parameter" }, { status: 400 });
  }

  // Look up shop
  const { data: shop, error } = await supabase
    .from("shops")
    .select("*")
    .eq("shop_domain", shopDomain)
    .single();

  if (error || !shop) {
    return NextResponse.json({ error: "Shop not found" }, { status: 404 });
  }

  try {
    // Generate report
    const report = await generateReport(shop.id);

    // Send via configured delivery method
    if (shop.delivery_method === "slack" && shop.slack_webhook_url) {
      await sendSlackReport(shop.slack_webhook_url, report);
    } else if (shop.report_email) {
      await sendEmailReport(shop.report_email, report);
    } else {
      return NextResponse.json(
        { error: "No delivery method configured. Please complete onboarding." },
        { status: 400 }
      );
    }

    // Do NOT mark sent_at — test sends should not block the real morning send

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Send test report error:", err);
    return NextResponse.json(
      { error: "Failed to generate or send report" },
      { status: 500 }
    );
  }
}
