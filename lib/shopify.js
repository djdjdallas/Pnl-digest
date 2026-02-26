/**
 * Execute a GraphQL query against the Shopify Admin API.
 */
export async function shopifyGraphQL(shopDomain, accessToken, query, variables = {}) {
  const url = `https://${shopDomain}/admin/api/2025-01/graphql.json`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Access-Token": accessToken,
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Shopify GraphQL error (${response.status}): ${text}`);
  }

  const json = await response.json();

  if (json.errors) {
    throw new Error(`Shopify GraphQL errors: ${JSON.stringify(json.errors)}`);
  }

  return json.data;
}

/**
 * Verify Shopify HMAC signature on query parameters.
 */
export function verifyHmac(queryParams, secret) {
  const crypto = require("crypto");

  const params = { ...queryParams };
  const hmac = params.hmac;
  delete params.hmac;

  const sortedKeys = Object.keys(params).sort();
  const message = sortedKeys.map((key) => `${key}=${params[key]}`).join("&");

  const computed = crypto
    .createHmac("sha256", secret)
    .update(message)
    .digest("hex");

  return crypto.timingSafeEqual(Buffer.from(computed), Buffer.from(hmac));
}

/**
 * Verify Shopify webhook HMAC signature from request body.
 */
export function verifyWebhookHmac(body, hmacHeader, secret) {
  const crypto = require("crypto");

  const computed = crypto
    .createHmac("sha256", secret)
    .update(body, "utf8")
    .digest("base64");

  return crypto.timingSafeEqual(
    Buffer.from(computed),
    Buffer.from(hmacHeader)
  );
}
