/* global process */
import { Outlet, redirect, useLoaderData, useRouteError } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { AppProvider } from "@shopify/shopify-app-react-router/react";
import { adminContext } from "../services/context.server";

export const loader = async ({ request }) => {
  const { planInfo } = await adminContext(request);
  const url = new URL(request.url);

  // Without a plan, everything except the Plans page sends the merchant there.
  if (planInfo.handle === "none" && url.pathname !== "/app/plans") {
    throw redirect(`/app/plans${url.search}`);
  }

  return {
    apiKey: process.env.SHOPIFY_API_KEY || "",
    planInfo: {
      handle: planInfo.handle,
      plan: planInfo.plan,
      isPlus: planInfo.isPlus,
      isDevStore: planInfo.isDevStore,
      trialEndsAt: planInfo.trialEndsAt,
    },
  };
};

export default function App() {
  const { apiKey, planInfo } = useLoaderData();
  const hasPlan = planInfo.handle !== "none";

  return (
    <AppProvider embedded apiKey={apiKey}>
      <s-app-nav>
        <s-link href="/app" rel="home">
          Home
        </s-link>
        {hasPlan && <s-link href="/app/upsells">Upsells</s-link>}
        {hasPlan && <s-link href="/app/discounts">Discounts</s-link>}
        {hasPlan && <s-link href="/app/messages">Messages</s-link>}
        {hasPlan && <s-link href="/app/banners">Banners</s-link>}
        <s-link href="/app/plans">Plans</s-link>
      </s-app-nav>
      <Outlet />
    </AppProvider>
  );
}

export function ErrorBoundary() {
  return boundary.error(useRouteError());
}

export const headers = (headersArgs) => boundary.headers(headersArgs);
