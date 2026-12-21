import { redirect } from "react-router";
import { login } from "../../shopify.server";

export const loader = async ({ request }) => {
  const url = new URL(request.url);

  if (url.searchParams.get("shop")) {
    throw redirect(`/app?${url.searchParams.toString()}`);
  }

  // Outside Shopify admin, show the login form (used during development).
  if (login) throw redirect("/auth/login");
  return null;
};

export default function Index() {
  return null;
}
