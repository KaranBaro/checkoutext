/* global process */
/**
 * React Router rejects form submissions (actions) whose Origin header doesn't
 * match the request URL, as CSRF protection. On Render the app runs behind a
 * proxy, so it sees requests as http:// while browsers send Origin: https://.
 * List the app's own public host(s) here so Save buttons work in production.
 * Actions are still protected by Shopify session-token authentication.
 */
const hosts = ["checkout-ext-8g2w.onrender.com"];

if (process.env.SHOPIFY_APP_URL) {
  try {
    hosts.push(new URL(process.env.SHOPIFY_APP_URL).host);
  } catch {
    // ignore an invalid URL
  }
}

/** @type {import('@react-router/dev/config').Config} */
export default {
  allowedActionOrigins: [...new Set(hosts)],
};
