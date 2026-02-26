import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function PATCH(request) {
  try {
    const body = await request.json();
    const { shop_domain, delivery_method, report_email, slack_webhook_url, delivery_time, timezone } = body;

    if (!shop_domain) {
      return NextResponse.json({ error: "shop_domain is required" }, { status: 400 });
    }

    if (!delivery_method || !["email", "slack"].includes(delivery_method)) {
      return NextResponse.json(
        { error: "delivery_method must be 'email' or 'slack'" },
        { status: 400 }
      );
    }

    if (delivery_method === "email" && !report_email) {
      return NextResponse.json(
        { error: "report_email is required for email delivery" },
        { status: 400 }
      );
    }

    if (delivery_method === "slack" && !slack_webhook_url) {
      return NextResponse.json(
        { error: "slack_webhook_url is required for Slack delivery" },
        { status: 400 }
      );
    }

    const updateData = {
      delivery_method,
      delivery_time: delivery_time || "08:00",
      timezone: timezone || "UTC",
    };

    if (delivery_method === "email") {
      updateData.report_email = report_email;
    } else {
      updateData.slack_webhook_url = slack_webhook_url;
    }

    const { error } = await supabase
      .from("shops")
      .update(updateData)
      .eq("shop_domain", shop_domain);

    if (error) {
      console.error("Preferences update error:", error);
      return NextResponse.json(
        { error: "Failed to update preferences" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Preferences PATCH error:", err);
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
