import {
  Html,
  Head,
  Body,
  Container,
  Section,
  Text,
  Link,
  Hr,
  Row,
  Column,
} from "@react-email/components";

export default function DailyReport({
  shopName = "Your Store",
  date = "Monday, January 6",
  revenue = 0,
  orders = 0,
  grossProfit = 0,
  revenueVsLastWeek = null,
  ordersVsLastWeek = null,
  preferencesUrl = "#",
}) {
  const formatCurrency = (amount) =>
    `$${Number(amount).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const formatComparison = (value) => {
    if (value === null || value === undefined) return null;
    if (value >= 0) {
      return { text: `\u25B2 +${value}%`, color: "#16a34a" };
    }
    return { text: `\u25BC ${value}%`, color: "#dc2626" };
  };

  const revenueComp = formatComparison(revenueVsLastWeek);
  const ordersComp = formatComparison(ordersVsLastWeek);

  return (
    <Html>
      <Head />
      <Body style={body}>
        <Container style={container}>
          {/* Dark header */}
          <Section style={header}>
            <Text style={headerShopName}>{shopName}</Text>
            <Text style={headerDate}>Daily P&L — {date}</Text>
          </Section>

          {/* White body */}
          <Section style={content}>
            {/* Hero revenue number */}
            <Text style={revenueLabel}>Revenue</Text>
            <Text style={revenueAmount}>{formatCurrency(revenue)}</Text>

            {revenueComp && (
              <Text style={{ ...comparisonText, color: revenueComp.color }}>
                {revenueComp.text} vs last week
              </Text>
            )}
            {!revenueComp && (
              <Text style={comparisonDash}>&mdash;</Text>
            )}

            <Hr style={divider} />

            {/* Two-column row: Orders | Gross Profit */}
            <Row>
              <Column style={metricColumn}>
                <Text style={metricLabel}>Orders</Text>
                <Text style={metricValue}>{orders}</Text>
                {ordersComp ? (
                  <Text style={{ ...comparisonSmall, color: ordersComp.color }}>
                    {ordersComp.text} vs last week
                  </Text>
                ) : (
                  <Text style={comparisonSmallDash}>&mdash;</Text>
                )}
              </Column>
              <Column style={metricColumn}>
                <Text style={metricLabel}>Gross Profit</Text>
                <Text style={metricValue}>{formatCurrency(grossProfit)}</Text>
              </Column>
            </Row>
          </Section>

          {/* Footer */}
          <Section style={footer}>
            <Text style={footerText}>
              Powered by PnL Digest &middot;{" "}
              <Link href={preferencesUrl} style={footerLink}>
                Manage preferences
              </Link>
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

const body = {
  backgroundColor: "#f4f4f5",
  fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  margin: 0,
  padding: "40px 0",
};

const container = {
  maxWidth: "560px",
  margin: "0 auto",
  backgroundColor: "#ffffff",
  borderRadius: "8px",
  overflow: "hidden",
};

const header = {
  backgroundColor: "#111827",
  padding: "32px 40px 24px",
};

const headerShopName = {
  color: "#ffffff",
  fontSize: "18px",
  fontWeight: "600",
  margin: "0 0 4px",
};

const headerDate = {
  color: "#9ca3af",
  fontSize: "14px",
  margin: "0",
};

const content = {
  padding: "32px 40px",
};

const revenueLabel = {
  color: "#6b7280",
  fontSize: "14px",
  fontWeight: "500",
  margin: "0 0 8px",
  textTransform: "uppercase",
  letterSpacing: "0.05em",
};

const revenueAmount = {
  color: "#111827",
  fontSize: "48px",
  fontWeight: "700",
  margin: "0 0 8px",
  lineHeight: "1",
};

const comparisonText = {
  fontSize: "14px",
  fontWeight: "600",
  margin: "0 0 24px",
};

const comparisonDash = {
  fontSize: "14px",
  color: "#9ca3af",
  margin: "0 0 24px",
};

const divider = {
  borderColor: "#e5e7eb",
  margin: "24px 0",
};

const metricColumn = {
  width: "50%",
  verticalAlign: "top",
};

const metricLabel = {
  color: "#6b7280",
  fontSize: "12px",
  fontWeight: "500",
  margin: "0 0 4px",
  textTransform: "uppercase",
  letterSpacing: "0.05em",
};

const metricValue = {
  color: "#111827",
  fontSize: "28px",
  fontWeight: "700",
  margin: "0 0 4px",
  lineHeight: "1.2",
};

const comparisonSmall = {
  fontSize: "13px",
  fontWeight: "600",
  margin: "0",
};

const comparisonSmallDash = {
  fontSize: "13px",
  color: "#9ca3af",
  margin: "0",
};

const footer = {
  padding: "20px 40px",
  backgroundColor: "#f9fafb",
};

const footerText = {
  color: "#9ca3af",
  fontSize: "12px",
  margin: "0",
  textAlign: "center",
};

const footerLink = {
  color: "#9ca3af",
  textDecoration: "underline",
};
