import { useEffect, useRef, useState } from "react";
import { redirect, useFetcher, useLoaderData, useNavigate } from "react-router";
import prisma from "../db.server";
import { adminContext, nextPosition, republish } from "../services/context.server";
import { assertContentAllowed, errorResult } from "../services/entitlements.server";
import { DateField, Select, TextArea, TextField, UrlField } from "../components/fields";
import { ResultBanner, UpgradeBanner, usePlan } from "../components/ui";
import { cheapestPlanWhere } from "../lib/plans";

const EMPTY = { name: "", imageUrl: "", imageRatio: null, altText: "", heading: "", body: "", linkUrl: "", linkLabel: "", placement: "checkout", status: "active", startsAt: "", endsAt: "" };
const day = (d) => (d ? new Date(d).toISOString().slice(0, 10) : "");

export const loader = async ({ request, params }) => {
  const { shop } = await adminContext(request);
  if (params.id === "new") return { isNew: true, banner: EMPTY };
  const row = await prisma.banner.findFirst({ where: { id: params.id, shop } });
  if (!row) throw redirect("/app/banners");
  return { isNew: false, banner: { ...row, startsAt: day(row.startsAt), endsAt: day(row.endsAt) } };
};

function safeUrl(value, { allowRelative = false } = {}) {
  const v = String(value || "").trim();
  if (!v) return "";
  if (allowRelative && v.startsWith("/")) return v;
  try {
    const url = new URL(v);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

// Keeps the width ÷ height ratio measured in the browser within sane limits.
function cleanRatio(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.round(Math.min(8, Math.max(0.5, n)) * 1000) / 1000;
}

export const action = async ({ request, params }) => {
  try {
    const ctx = await adminContext(request);
    assertContentAllowed(ctx.plan);
    const b = await request.json();
    const imageUrl = safeUrl(b.imageUrl);
    const linkUrl = safeUrl(b.linkUrl, { allowRelative: true });
    if (!imageUrl) return { ok: false, error: "Upload an image or paste an https image URL." };
    if (linkUrl === null) return { ok: false, error: "The link must start with https:// or /." };

    const data = {
      name: String(b.name || "").trim().slice(0, 120) || "Banner",
      imageUrl,
      altText: String(b.altText || "").trim().slice(0, 200),
      imageRatio: cleanRatio(b.imageRatio),
      heading: String(b.heading || "").trim().slice(0, 120),
      body: String(b.body || "").trim().slice(0, 400),
      linkUrl,
      linkLabel: String(b.linkLabel || "").trim().slice(0, 40),
      placement: ["checkout", "thankyou", "both"].includes(b.placement) ? b.placement : "checkout",
      status: b.status === "draft" ? "draft" : "active",
      startsAt: b.startsAt ? new Date(`${b.startsAt}T00:00:00Z`) : null,
      endsAt: b.endsAt ? new Date(`${b.endsAt}T23:59:59Z`) : null,
    };

    let id = params.id;
    if (id === "new") {
      id = (await prisma.banner.create({ data: { ...data, shop: ctx.shop, position: await nextPosition("banner", ctx.shop) } })).id;
    } else {
      await prisma.banner.updateMany({ where: { id, shop: ctx.shop }, data });
    }
    await republish(ctx);
    return { ok: true, message: "Banner saved", id };
  } catch (error) {
    return errorResult(error);
  }
};

export default function BannerEditor() {
  const { banner, isNew } = useLoaderData();
  const { plan } = usePlan();
  const fetcher = useFetcher();
  const navigate = useNavigate();
  const [form, setForm] = useState(banner);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const fileInput = useRef(null);
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));
  const savedId = fetcher.data?.ok ? fetcher.data.id : null;

  useEffect(() => {
    if (isNew && savedId) navigate(`/app/banners/${savedId}`, { replace: true });
  }, [isNew, savedId, navigate]);

  // Measure the image so checkout can show it at its real shape (not a square box).
  useEffect(() => {
    const src = form.imageUrl;
    if (!src || !/^https:\/\//.test(src)) return undefined;
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (!cancelled && img.naturalWidth && img.naturalHeight) {
        setForm((f) => (f.imageUrl === src ? { ...f, imageRatio: img.naturalWidth / img.naturalHeight } : f));
      }
    };
    img.src = src;
    return () => {
      cancelled = true;
    };
  }, [form.imageUrl]);

  if (!plan.content) {
    return (
      <s-page heading="Banner">
        <UpgradeBanner feature="Image banners" planName={cheapestPlanWhere((p) => p.content)?.name} />
      </s-page>
    );
  }

  const upload = async (file) => {
    if (!file) return;
    if (!/^image\/(png|jpe?g|gif|webp)$/.test(file.type)) {
      setUploadError("Use a PNG, JPG, GIF or WebP image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError("Images must be under 5 MB.");
      return;
    }
    setUploading(true);
    setUploadError("");
    try {
      const body = new FormData();
      body.append("file", file);
      body.append("alt", form.altText || form.name || "");
      const res = await fetch("/api/upload", { method: "POST", body });
      const result = await res.json();
      if (!res.ok || !result.url) throw new Error(result.error || "Upload failed");
      setForm((f) => ({ ...f, imageUrl: result.url }));
    } catch (e) {
      setUploadError(e.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <s-page heading={isNew ? "Create banner" : form.name || "Edit banner"}>
      <s-button
        slot="primary-action"
        variant="primary"
        onClick={() => fetcher.submit(form, { method: "post", encType: "application/json" })}
        {...(fetcher.state !== "idle" ? { loading: true } : {})}
      >
        Save
      </s-button>
      <s-button slot="secondary-actions" onClick={() => navigate("/app/banners")}>
        Back to banners
      </s-button>
      <ResultBanner result={fetcher.data} />

      <s-section heading="Image">
        <s-stack gap="base">
          {form.imageUrl ? (
            <s-box maxInlineSize="480px" border="base" borderRadius="base" overflow="hidden">
              <s-image src={form.imageUrl} alt={form.altText} />
            </s-box>
          ) : (
            <s-paragraph color="subdued">Wide images work best, around 1200 × 400 px.</s-paragraph>
          )}
          <input
            ref={fileInput}
            type="file"
            accept="image/png,image/jpeg,image/gif,image/webp"
            style={{ display: "none" }}
            onChange={(e) => upload(e.target.files?.[0])}
          />
          <s-stack direction="inline" gap="small">
            <s-button onClick={() => fileInput.current?.click()} {...(uploading ? { loading: true } : {})}>
              {form.imageUrl ? "Replace image" : "Upload image"}
            </s-button>
          </s-stack>
          {uploadError && <s-banner tone="critical">{uploadError}</s-banner>}
          <UrlField label="…or image URL" value={form.imageUrl} onChange={set("imageUrl")} placeholder="https://cdn.shopify.com/…" />
          <TextField label="Alt text" value={form.altText} onChange={set("altText")} details="Describes the image for screen readers." />
        </s-stack>
      </s-section>

      <s-section heading="Text and link (optional)">
        <s-stack gap="base">
          <TextField label="Name (only you see this)" value={form.name} onChange={set("name")} />
          <TextField label="Heading" value={form.heading} onChange={set("heading")} maxLength={120} />
          <TextArea label="Text" value={form.body} onChange={set("body")} maxLength={400} />
          <s-grid gridTemplateColumns="2fr 1fr" gap="base">
            <UrlField label="Link" value={form.linkUrl} onChange={set("linkUrl")} placeholder="https://your-store.com/collections/sale" />
            <TextField label="Link text" value={form.linkLabel} onChange={set("linkLabel")} placeholder="Shop now" />
          </s-grid>
        </s-stack>
      </s-section>

      <s-section heading="Where and when">
        <s-stack gap="base">
          <Select
            label="Show on"
            value={form.placement}
            onChange={set("placement")}
            options={[
              { value: "checkout", label: "Checkout" },
              { value: "thankyou", label: "Thank-you page" },
              { value: "both", label: "Both" },
            ]}
          />
          <s-grid gridTemplateColumns="1fr 1fr" gap="base">
            <DateField label="Start date (optional)" value={form.startsAt} onChange={set("startsAt")} />
            <DateField label="End date (optional)" value={form.endsAt} onChange={set("endsAt")} />
          </s-grid>
          <Select
            label="Status"
            value={form.status}
            onChange={set("status")}
            options={[
              { value: "active", label: "Active" },
              { value: "draft", label: "Draft" },
            ]}
          />
        </s-stack>
      </s-section>
    </s-page>
  );
}
