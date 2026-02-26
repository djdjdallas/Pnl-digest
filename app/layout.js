import "./globals.css";

export const metadata = {
  title: "PnL Digest — Daily Shopify P&L Reports",
  description:
    "Your daily Shopify P&L summary delivered to your inbox or Slack every morning. No dashboard needed.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
