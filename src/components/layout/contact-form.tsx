"use client";

import { CheckCircle2, Loader2, Send } from "lucide-react";
import { useState } from "react";

export function ContactForm() {
  const [form, setForm] = useState({ name: "", email: "", phone: "", message: "" });
  const [state, setState] = useState<{ busy: boolean; ok?: boolean; msg?: string }>({ busy: false });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  if (state.ok) {
    return (
      <div className="card flex flex-col items-center justify-center gap-3 p-10 text-center">
        <CheckCircle2 className="h-12 w-12 text-leaf" />
        <p className="font-display text-3xl">Thank you!</p>
        <p className="text-ink-soft">We&apos;ve received your message and will reply within a day.</p>
      </div>
    );
  }

  return (
    <form
      className="card grid gap-4 p-6 sm:grid-cols-2 sm:p-8"
      onSubmit={async (e) => {
        e.preventDefault();
        setState({ busy: true });
        try {
          const res = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
          const data = (await res.json()) as { error?: string };
          if (!res.ok) throw new Error(data.error);
          setState({ busy: false, ok: true });
        } catch (err) {
          setState({ busy: false, ok: false, msg: err instanceof Error && err.message ? err.message : "Couldn't send your message." });
        }
      }}
    >
      <div>
        <label htmlFor="c-name" className="label">
          Name
        </label>
        <input id="c-name" required minLength={2} value={form.name} onChange={set("name")} className="input" autoComplete="name" />
      </div>
      <div>
        <label htmlFor="c-email" className="label">
          Email
        </label>
        <input id="c-email" type="email" required value={form.email} onChange={set("email")} className="input" autoComplete="email" />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="c-phone" className="label">
          Phone (optional)
        </label>
        <input id="c-phone" type="tel" value={form.phone} onChange={set("phone")} className="input" autoComplete="tel" />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="c-msg" className="label">
          Message
        </label>
        <textarea id="c-msg" required minLength={10} rows={6} value={form.message} onChange={set("message")} className="input" />
      </div>
      {state.msg && (
        <p role="alert" className="text-sm text-maroon sm:col-span-2">
          {state.msg}
        </p>
      )}
      <button type="submit" disabled={state.busy} className="btn-primary sm:col-span-2">
        {state.busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Send message
      </button>
    </form>
  );
}
