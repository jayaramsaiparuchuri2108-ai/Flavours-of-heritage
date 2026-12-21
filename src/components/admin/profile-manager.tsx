"use client";

import { CheckCircle2 } from "lucide-react";
import { useState } from "react";
import type { BusinessProfile, PostalAddress } from "@/db/schema";
import { adminFetch, ErrorNote, Field, PageHeader, Panel, SaveButton, Switch, useMutation } from "./ui";

const STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala",
  "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
  "Uttar Pradesh", "Uttarakhand", "West Bengal", "Andaman and Nicobar Islands", "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Jammu and Kashmir",
  "Ladakh", "Lakshadweep", "Puducherry",
];

export function ProfileManager({ profile, dbReady }: { profile: BusinessProfile; dbReady: boolean }) {
  const [p, setP] = useState<BusinessProfile>(profile);
  const [saved, setSaved] = useState(false);
  const { run, busy, error } = useMutation();
  const up = <K extends keyof BusinessProfile>(k: K, v: BusinessProfile[K]) => {
    setSaved(false);
    setP((x) => ({ ...x, [k]: v }));
  };

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const ok = await run(() => adminFetch("/api/admin/profile", "PUT", p));
    if (ok) setSaved(true);
  }

  const text = (k: keyof BusinessProfile, label: string, opts: { type?: string; placeholder?: string; hint?: string; required?: boolean; className?: string; maxLength?: number } = {}) => (
    <Field label={label} htmlFor={`bp-${k}`} hint={opts.hint} className={opts.className}>
      <input
        id={`bp-${k}`}
        type={opts.type ?? "text"}
        required={opts.required}
        maxLength={opts.maxLength}
        value={String(p[k] ?? "")}
        onChange={(e) => up(k, e.target.value as never)}
        placeholder={opts.placeholder}
        className="input"
      />
    </Field>
  );

  return (
    <form onSubmit={save}>
      <PageHeader
        title="Business profile"
        description="Your brand, legal and contact details — used across the store, emails and invoices."
        actions={
          <SaveButton busy={busy} disabled={!dbReady || busy}>
            Save profile
          </SaveButton>
        }
      />
      <div className="space-y-6">
        <ErrorNote error={error} />
        {saved && (
          <p role="status" className="flex items-center gap-2 rounded-xl bg-leaf/10 px-4 py-3 text-sm font-semibold text-leaf">
            <CheckCircle2 className="h-4 w-4" /> Profile saved. Store contact details have been updated too.
          </p>
        )}
        {!dbReady && <p className="rounded-xl bg-amber-100 px-4 py-3 text-sm text-amber-900">Connect the database to save the profile.</p>}

        <Panel title="Brand">
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            {text("brandName", "Brand name", { required: true, maxLength: 80 })}
            {text("legalName", "Legal entity name", { placeholder: "e.g. Heritage Foods (Proprietorship)", hint: "As registered for GST / FSSAI." })}
            {text("tagline", "Tagline", { className: "sm:col-span-2", maxLength: 160 })}
            {text("ownerName", "Owner / proprietor")}
            {text("contactPerson", "Contact person", { hint: "Who customers and couriers should ask for." })}
          </div>
        </Panel>

        <Panel title="Contact">
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            {text("supportEmail", "Support email", { type: "email", required: true, hint: "Shown on the site; replies to customer emails go here." })}
            {text("ordersEmail", "Orders email", { type: "email", hint: "Optional — for order and return notifications." })}
            {text("phone", "Phone", { type: "tel", placeholder: "+91 94927 15045" })}
            {text("whatsapp", "WhatsApp number", { placeholder: "919492715045", hint: "Digits only, with country code — used for wa.me links." })}
            {text("operatingHours", "Operating hours", { className: "sm:col-span-2", placeholder: "Mon–Sat, 9:00 AM – 7:00 PM IST" })}
          </div>
        </Panel>

        <Panel title="Compliance">
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            {text("gstin", "GSTIN", { placeholder: "37ABCDE1234F1Z5", maxLength: 15, hint: "15 characters. Leave blank if not registered." })}
            {text("fssai", "FSSAI licence / registration no.", { placeholder: "14 digits", maxLength: 14, hint: "Shown in the site footer, as food-labelling rules require." })}
          </div>
        </Panel>

        <Panel title="Addresses">
          <div className="space-y-6 p-5">
            <AddressFields legend="Registered address" value={p.registeredAddress} onChange={(v) => up("registeredAddress", v)} idPrefix="reg" />
            <Switch label="Pickup address is the same as registered address" checked={p.pickupSameAsRegistered} onChange={(v) => up("pickupSameAsRegistered", v)} />
            {!p.pickupSameAsRegistered && <AddressFields legend="Pickup / warehouse address (for couriers)" value={p.pickupAddress} onChange={(v) => up("pickupAddress", v)} idPrefix="pick" />}
          </div>
        </Panel>

        <Panel title="Links">
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            {text("websiteUrl", "Website", { type: "url", placeholder: "https://flavoursofheritage.com" })}
            {text("instagramUrl", "Instagram", { type: "url", placeholder: "https://instagram.com/…" })}
            {text("facebookUrl", "Facebook", { type: "url" })}
            {text("youtubeUrl", "YouTube", { type: "url" })}
            {text("xUrl", "X (Twitter)", { type: "url" })}
            {text("googleBusinessUrl", "Google Business profile", { type: "url" })}
            {text("googleReviewUrl", "Google “Leave a review” link", { type: "url", hint: "Shown on the homepage reviews section." })}
            {text("googlePlaceId", "Google Place ID (for review sync)", { placeholder: "ChIJ…", hint: "From Google's Place ID Finder. A share link won't work here." })}
            {text("amazonUrl", "Amazon storefront", { type: "url" })}
            {text("flipkartUrl", "Flipkart storefront", { type: "url" })}
          </div>
          <p className="px-5 pb-5 text-[11px] text-ink-muted">Links must start with https://.</p>
        </Panel>
      </div>
    </form>
  );
}

function AddressFields({ legend, value, onChange, idPrefix }: { legend: string; value: PostalAddress; onChange: (v: PostalAddress) => void; idPrefix: string }) {
  const set = (k: keyof PostalAddress, v: string) => onChange({ ...value, [k]: v });
  return (
    <fieldset className="grid gap-4 sm:grid-cols-2">
      <legend className="label mb-2">{legend}</legend>
      <Field label="Address line 1" htmlFor={`${idPrefix}-l1`} className="sm:col-span-2">
        <input id={`${idPrefix}-l1`} value={value.line1} onChange={(e) => set("line1", e.target.value)} className="input" autoComplete="address-line1" />
      </Field>
      <Field label="Address line 2" htmlFor={`${idPrefix}-l2`} className="sm:col-span-2">
        <input id={`${idPrefix}-l2`} value={value.line2} onChange={(e) => set("line2", e.target.value)} className="input" autoComplete="address-line2" />
      </Field>
      <Field label="City" htmlFor={`${idPrefix}-city`}>
        <input id={`${idPrefix}-city`} value={value.city} onChange={(e) => set("city", e.target.value)} className="input" />
      </Field>
      <Field label="State" htmlFor={`${idPrefix}-state`}>
        <select id={`${idPrefix}-state`} value={value.state} onChange={(e) => set("state", e.target.value)} className="input">
          <option value="">— Select —</option>
          {STATES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </Field>
      <Field label="Pincode" htmlFor={`${idPrefix}-pin`}>
        <input id={`${idPrefix}-pin`} inputMode="numeric" pattern="[1-9][0-9]{5}" maxLength={6} value={value.pincode} onChange={(e) => set("pincode", e.target.value.replace(/\D/g, ""))} className="input" />
      </Field>
    </fieldset>
  );
}
