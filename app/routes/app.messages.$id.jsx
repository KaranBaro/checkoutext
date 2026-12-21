import { useEffect, useState } from "react";
import { redirect, useFetcher, useLoaderData, useNavigate } from "react-router";
import prisma from "../db.server";
import { adminContext, nextPosition, republish } from "../services/context.server";
import { assertContentAllowed, errorResult } from "../services/entitlements.server";
import { toNumberOrNull } from "../services/admin.server";
import { DateField, NumberField, Select, TextArea, TextField } from "../components/fields";
import { ResultBanner, UpgradeBanner, usePlan } from "../components/ui";
import { cheapestPlanWhere } from "../lib/plans";

const EMPTY = { name: "", heading: "", body: "", tone: "info", placement: "checkout", status: "active", minSubtotal: "", startsAt: "", endsAt: "" };
const day = (d) => (d ? new Date(d).toISOString().slice(0, 10) : "");

export const loader = async ({ request, params }) => {
  const { shop } = await adminContext(request);
  if (params.id === "new") return { isNew: true, message: EMPTY };
  const row = await prisma.message.findFirst({ where: { id: params.id, shop } });
  if (!row) throw redirect("/app/messages");
  return { isNew: false, message: { ...row, minSubtotal: row.minSubtotal ?? "", startsAt: day(row.startsAt), endsAt: day(row.endsAt) } };
};

export const action = async ({ request, params }) => {
  try {
    const ctx = await adminContext(request);
    assertContentAllowed(ctx.plan);
    const b = await request.json();
    const data = {
      name: String(b.name || "").trim().slice(0, 120),
      heading: String(b.heading || "").trim().slice(0, 120),
      body: String(b.body || "").trim().slice(0, 1000),
      tone: ["info", "success", "warning", "critical", "plain"].includes(b.tone) ? b.tone : "info",
      placement: ["checkout", "thankyou", "both"].includes(b.placement) ? b.placement : "checkout",
      status: b.status === "draft" ? "draft" : "active",
      minSubtotal: toNumberOrNull(b.minSubtotal),
      startsAt: b.startsAt ? new Date(`${b.startsAt}T00:00:00Z`) : null,
      endsAt: b.endsAt ? new Date(`${b.endsAt}T23:59:59Z`) : null,
    };
    if (!data.name) return { ok: false, error: "Give the message a name." };
    if (!data.body) return { ok: false, error: "Write the message text." };
    if (data.startsAt && data.endsAt && data.endsAt < data.startsAt) {
      return { ok: false, error: "The end date is before the start date." };
    }

    let id = params.id;
    if (id === "new") {
      id = (await prisma.message.create({ data: { ...data, shop: ctx.shop, position: await nextPosition("message", ctx.shop) } })).id;
    } else {
      await prisma.message.updateMany({ where: { id, shop: ctx.shop }, data });
    }
    await republish(ctx);
    return { ok: true, message: "Message saved", id };
  } catch (error) {
    return errorResult(error);
  }
};

const TONE_PREVIEW = { info: "info", success: "success", warning: "warning", critical: "critical" };

export default function MessageEditor() {
  const { message, isNew } = useLoaderData();
  const { plan } = usePlan();
  const fetcher = useFetcher();
  const navigate = useNavigate();
  const [form, setForm] = useState(message);
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));
  const savedId = fetcher.data?.ok ? fetcher.data.id : null;

  useEffect(() => {
    if (isNew && savedId) navigate(`/app/messages/${savedId}`, { replace: true });
  }, [isNew, savedId, navigate]);

  if (!plan.content) {
    return (
      <s-page heading="Message">
        <UpgradeBanner feature="Custom messages" planName={cheapestPlanWhere((p) => p.content)?.name} />
      </s-page>
    );
  }

  return (
    <s-page heading={isNew ? "Create message" : form.name || "Edit message"}>
      <s-button
        slot="primary-action"
        variant="primary"
        onClick={() => fetcher.submit(form, { method: "post", encType: "application/json" })}
        {...(fetcher.state !== "idle" ? { loading: true } : {})}
      >
        Save
      </s-button>
      <s-button slot="secondary-actions" onClick={() => navigate("/app/messages")}>
        Back to messages
      </s-button>
      <ResultBanner result={fetcher.data} />

      <s-section heading="Message">
        <s-stack gap="base">
          <TextField label="Name (only you see this)" value={form.name} onChange={set("name")} />
          <TextField label="Heading (optional)" value={form.heading} onChange={set("heading")} maxLength={120} />
          <TextArea label="Text" value={form.body} onChange={set("body")} rows={4} maxLength={1000} />
          <Select
            label="Style"
            value={form.tone}
            onChange={set("tone")}
            options={[
              { value: "info", label: "Info (blue)" },
              { value: "success", label: "Success (green)" },
              { value: "warning", label: "Warning (yellow)" },
              { value: "critical", label: "Important (red)" },
              { value: "plain", label: "Plain text, no box" },
            ]}
          />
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
          <NumberField
            label="Only when the cart subtotal is at least (optional)"
            value={form.minSubtotal}
            onChange={set("minSubtotal")}
            min={0}
          />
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

      <s-section slot="aside" heading="Preview">
        {form.tone === "plain" ? (
          <s-stack gap="small">
            {form.heading && <s-text type="strong">{form.heading}</s-text>}
            <s-text>{form.body || "Your message"}</s-text>
          </s-stack>
        ) : (
          <s-banner tone={TONE_PREVIEW[form.tone]} heading={form.heading || undefined}>
            {form.body || "Your message"}
          </s-banner>
        )}
      </s-section>
    </s-page>
  );
}
