import { Resend } from "resend";
import { render } from "@react-email/components";
import DailyReport from "@/emails/DailyReport";

let _resend = null;
function getResend() {
  if (!_resend) {
    _resend = new Resend(process.env.RESEND_API_KEY);
  }
  return _resend;
}

/**
 * Send the daily P&L report via email using Resend.
 * @param {string} toEmail - Recipient email address
 * @param {object} report - Report data from generateReport()
 */
export async function sendEmailReport(toEmail, report) {
  const appUrl = process.env.APP_URL;
  const preferencesUrl = `${appUrl}/api/preferences?shop=${encodeURIComponent(report.shopDomain)}&token=${encodeURIComponent(report.accessToken)}`;

  const html = await render(
    DailyReport({
      shopName: report.shopName,
      date: report.date,
      revenue: report.revenue,
      orders: report.orders,
      grossProfit: report.grossProfit,
      revenueVsLastWeek: report.revenueVsLastWeek,
      ordersVsLastWeek: report.ordersVsLastWeek,
      preferencesUrl,
    })
  );

  const { error } = await getResend().emails.send({
    from: "PnL Digest <reports@yourdomain.com>",
    to: toEmail,
    subject: `Your daily P&L — ${report.date}`,
    html,
  });

  if (error) {
    throw new Error(`Resend error: ${JSON.stringify(error)}`);
  }
}
