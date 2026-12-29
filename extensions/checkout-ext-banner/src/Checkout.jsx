import "@shopify/ui-extensions/preact";
import { render } from "preact";
import { absoluteUrl, currentPage, isScheduledNow, readConfig } from "../../../shared/checkout.js";

export default async () => {
  render(<BannerBlock />, document.body);
};

function BannerBlock() {
  const config = readConfig();
  const page = currentPage();
  const banners = config.banners.filter((b) => b.pages.includes(page) && isScheduledNow(b) && b.imageUrl);

  if (!banners.length) return null;

  return (
    <s-stack gap="base">
      {banners.map((b) => {
        const href = absoluteUrl(b.linkUrl);
        return (
          <s-stack key={b.id} gap="small">
            <s-image
              src={b.imageUrl}
              alt={b.altText || b.heading || ""}
              aspectRatio={b.aspectRatio || "3"}
              objectFit="contain"
              borderRadius="base"
              inlineSize="fill"
            />
            {(b.heading || b.body) && (
              <s-stack gap="small-300">
                {b.heading && <s-text type="strong">{b.heading}</s-text>}
                {b.body && <s-text color="subdued">{b.body}</s-text>}
              </s-stack>
            )}
            {href && (
              <s-button variant="secondary" href={href} target="_blank">
                {b.linkLabel || "Learn more"}
              </s-button>
            )}
          </s-stack>
        );
      })}
    </s-stack>
  );
}
