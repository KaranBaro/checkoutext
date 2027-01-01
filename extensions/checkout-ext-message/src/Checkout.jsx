import "@shopify/ui-extensions/preact";
import { render } from "preact";
import { currentPage, isScheduledNow, meetsMinimum, readConfig } from "../../../shared/checkout.js";

export default async () => {
  render(<MessageBlock />, document.body);
};

const BANNER_TONES = ["info", "success", "warning", "critical"];

function MessageBlock() {
  const config = readConfig();
  const page = currentPage();
  const messages = config.messages.filter(
    (m) => m.pages.includes(page) && isScheduledNow(m) && meetsMinimum(m, config),
  );

  if (!messages.length) return null;

  return (
    <s-stack gap="base">
      {messages.map((m) =>
        m.tone === "plain" || !BANNER_TONES.includes(m.tone) ? (
          <s-stack key={m.id} gap="small-200">
            {m.heading && <s-text type="strong">{m.heading}</s-text>}
            <s-text>{m.body}</s-text>
          </s-stack>
        ) : (
          <s-banner key={m.id} tone={m.tone} heading={m.heading || undefined}>
            {m.body}
          </s-banner>
        ),
      )}
    </s-stack>
  );
}
