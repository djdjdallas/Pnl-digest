/**
 * Send a P&L report to Slack via incoming webhook.
 * @param {string} webhookUrl - Slack incoming webhook URL
 * @param {object} report - Report data from generateReport()
 */
export async function sendSlackReport(webhookUrl, report) {
  const revenueComparison = report.revenueVsLastWeek !== null
    ? report.revenueVsLastWeek >= 0
      ? ` | ${String.fromCodePoint(0x25B2)} +${report.revenueVsLastWeek}% vs last week`
      : ` | ${String.fromCodePoint(0x25BC)} ${report.revenueVsLastWeek}% vs last week`
    : "";

  const ordersComparison = report.ordersVsLastWeek !== null
    ? report.ordersVsLastWeek >= 0
      ? ` | ${String.fromCodePoint(0x25B2)} +${report.ordersVsLastWeek}% vs last week`
      : ` | ${String.fromCodePoint(0x25BC)} ${report.ordersVsLastWeek}% vs last week`
    : "";

  const payload = {
    blocks: [
      {
        type: "header",
        text: {
          type: "plain_text",
          text: `Daily P&L — ${report.date}`,
          emoji: true,
        },
      },
      { type: "divider" },
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: `*Revenue*\n$${report.revenue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}${revenueComparison}`,
        },
      },
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: `*Orders*\n${report.orders}${ordersComparison}`,
        },
      },
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: `*Gross Profit*\n$${report.grossProfit.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        },
      },
      { type: "divider" },
      {
        type: "context",
        elements: [
          {
            type: "mrkdwn",
            text: "Powered by PnL Digest",
          },
        ],
      },
    ],
  };

  try {
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const text = await response.text();
      console.error(`Slack webhook error (${response.status}): ${text}`);
    }
  } catch (err) {
    console.error("Slack webhook failed:", err.message);
  }
}
