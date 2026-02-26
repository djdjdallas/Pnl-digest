import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

/**
 * GET /api/preferences?shop={shop_domain}&token={access_token}
 * Returns an HTML page for managing preferences.
 */
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const shopDomain = searchParams.get("shop");
  const token = searchParams.get("token");

  if (!shopDomain || !token) {
    return new Response("Missing shop or token parameter", { status: 400 });
  }

  // Validate token matches stored access_token
  const { data: shop, error } = await supabase
    .from("shops")
    .select("*")
    .eq("shop_domain", shopDomain)
    .single();

  if (error || !shop) {
    return new Response("Shop not found", { status: 404 });
  }

  if (shop.access_token !== token) {
    return new Response("Unauthorized", { status: 401 });
  }

  const appUrl = process.env.APP_URL;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Manage Preferences — PnL Digest</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: system-ui, -apple-system, sans-serif; background: #f4f4f5; padding: 40px 20px; color: #111827; }
    .container { max-width: 480px; margin: 0 auto; background: white; border-radius: 12px; padding: 32px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
    h1 { font-size: 20px; margin-bottom: 4px; }
    .subtitle { color: #6b7280; font-size: 14px; margin-bottom: 24px; }
    label { display: block; font-size: 14px; font-weight: 500; margin-bottom: 6px; }
    select, input { width: 100%; padding: 10px 12px; border: 1px solid #d1d5db; border-radius: 8px; font-size: 14px; margin-bottom: 16px; }
    button { width: 100%; padding: 12px; background: #111827; color: white; border: none; border-radius: 8px; font-size: 14px; font-weight: 500; cursor: pointer; }
    button:hover { background: #1f2937; }
    .success { color: #16a34a; font-size: 14px; margin-top: 12px; display: none; }
    .error { color: #dc2626; font-size: 14px; margin-top: 12px; display: none; }
    #slack-field, #email-field { display: none; }
  </style>
</head>
<body>
  <div class="container">
    <h1>Manage Preferences</h1>
    <p class="subtitle">${shop.shop_name || shop.shop_domain}</p>

    <form id="prefs-form">
      <label for="delivery_method">Delivery Method</label>
      <select id="delivery_method" name="delivery_method" onchange="toggleFields()">
        <option value="email" ${shop.delivery_method === "email" ? "selected" : ""}>Email</option>
        <option value="slack" ${shop.delivery_method === "slack" ? "selected" : ""}>Slack</option>
      </select>

      <div id="email-field">
        <label for="report_email">Report Email</label>
        <input type="email" id="report_email" name="report_email" value="${shop.report_email || ""}" placeholder="you@yourstore.com" />
      </div>

      <div id="slack-field">
        <label for="slack_webhook_url">Slack Webhook URL</label>
        <input type="url" id="slack_webhook_url" name="slack_webhook_url" value="${shop.slack_webhook_url || ""}" placeholder="https://hooks.slack.com/services/..." />
      </div>

      <label for="delivery_time">Delivery Time</label>
      <select id="delivery_time" name="delivery_time">
        ${["06:00", "07:00", "08:00", "09:00", "10:00"]
          .map(
            (t) =>
              `<option value="${t}" ${shop.delivery_time === t ? "selected" : ""}>${formatTime(t)}</option>`
          )
          .join("")}
      </select>

      <label for="timezone">Timezone</label>
      <input type="text" id="timezone" name="timezone" value="${shop.timezone || "UTC"}" placeholder="America/New_York" />

      <button type="submit">Save Preferences</button>
      <p class="success" id="success-msg">Preferences saved successfully!</p>
      <p class="error" id="error-msg">Failed to save. Please try again.</p>
    </form>
  </div>

  <script>
    function toggleFields() {
      const method = document.getElementById("delivery_method").value;
      document.getElementById("email-field").style.display = method === "email" ? "block" : "none";
      document.getElementById("slack-field").style.display = method === "slack" ? "block" : "none";
    }
    toggleFields();

    document.getElementById("prefs-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const method = document.getElementById("delivery_method").value;
      const body = {
        shop_domain: "${shopDomain}",
        delivery_method: method,
        delivery_time: document.getElementById("delivery_time").value,
        timezone: document.getElementById("timezone").value,
      };
      if (method === "email") {
        body.report_email = document.getElementById("report_email").value;
      } else {
        body.slack_webhook_url = document.getElementById("slack_webhook_url").value;
      }

      try {
        const res = await fetch("${appUrl}/api/shops/preferences", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        if (res.ok) {
          document.getElementById("success-msg").style.display = "block";
          document.getElementById("error-msg").style.display = "none";
        } else {
          throw new Error("Failed");
        }
      } catch {
        document.getElementById("error-msg").style.display = "block";
        document.getElementById("success-msg").style.display = "none";
      }
    });
  </script>
</body>
</html>`;

  return new Response(html, {
    headers: { "Content-Type": "text/html" },
  });
}

function formatTime(time) {
  const [h] = time.split(":");
  const hour = parseInt(h, 10);
  const ampm = hour >= 12 ? "PM" : "AM";
  const display = hour > 12 ? hour - 12 : hour;
  return `${display}:00 ${ampm}`;
}
