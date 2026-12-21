/**
 * Uploads a banner image to the merchant's Shopify Files and returns its CDN URL.
 * Flow: stagedUploadsCreate -> POST the file to the staged target -> fileCreate
 * -> wait until Shopify has processed the image.
 */
import { adminContext } from "../services/context.server";
import { assertContentAllowed, errorResult } from "../services/entitlements.server";
import { gql, throwOnUserErrors } from "../services/admin.server";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED = ["image/png", "image/jpeg", "image/gif", "image/webp"];

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });

export const action = async ({ request }) => {
  try {
    const ctx = await adminContext(request);
    assertContentAllowed(ctx.plan);

    const form = await request.formData();
    const file = form.get("file");
    const alt = String(form.get("alt") || "").slice(0, 200);
    if (!file || typeof file === "string") return json({ error: "No file received." }, 400);
    if (!ALLOWED.includes(file.type)) return json({ error: "Use a PNG, JPG, GIF or WebP image." }, 400);
    if (file.size > MAX_BYTES) return json({ error: "Images must be under 5 MB." }, 400);

    const staged = await gql(
      ctx.admin,
      `#graphql
      mutation CheckoutExtStagedUpload($input: [StagedUploadInput!]!) {
        stagedUploadsCreate(input: $input) {
          stagedTargets { url resourceUrl parameters { name value } }
          userErrors { field message }
        }
      }`,
      {
        input: [
          { filename: file.name || "banner", mimeType: file.type, httpMethod: "POST", resource: "IMAGE", fileSize: String(file.size) },
        ],
      },
    );
    const target = throwOnUserErrors(staged.stagedUploadsCreate, "Upload").stagedTargets[0];

    const upload = new FormData();
    for (const p of target.parameters) upload.append(p.name, p.value);
    upload.append("file", file);
    const uploadRes = await fetch(target.url, { method: "POST", body: upload });
    if (!uploadRes.ok) throw new Error(`Upload to Shopify failed (${uploadRes.status})`);

    const created = await gql(
      ctx.admin,
      `#graphql
      mutation CheckoutExtFileCreate($files: [FileCreateInput!]!) {
        fileCreate(files: $files) {
          files { id fileStatus ... on MediaImage { image { url } } }
          userErrors { field message }
        }
      }`,
      { files: [{ originalSource: target.resourceUrl, contentType: "IMAGE", alt }] },
    );
    const fileNode = throwOnUserErrors(created.fileCreate, "Saving file").files[0];

    // Shopify processes images asynchronously; wait up to ~10 seconds.
    let url = fileNode.image?.url;
    for (let i = 0; !url && i < 20; i++) {
      await new Promise((r) => setTimeout(r, 500));
      const check = await gql(
        ctx.admin,
        `#graphql
        query CheckoutExtFileStatus($id: ID!) {
          node(id: $id) { ... on MediaImage { fileStatus image { url } } }
        }`,
        { id: fileNode.id },
      );
      if (check.node?.fileStatus === "FAILED") throw new Error("Shopify couldn't process this image.");
      url = check.node?.image?.url;
    }
    if (!url) return json({ error: "The image is still processing. Try saving again in a moment." }, 202);

    return json({ url });
  } catch (error) {
    const result = errorResult(error);
    return json({ error: result.error }, 400);
  }
};
