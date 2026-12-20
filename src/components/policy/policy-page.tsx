import { PageHero } from "@/components/layout/page-hero";
import { getSettings } from "@/lib/data";

export type PolicySection = { heading: string; body: (string | string[])[] };

export async function PolicyPage({ title, intro, updated, sections }: { title: string; intro: string; updated: string; sections: PolicySection[] }) {
  const s = await getSettings();
  return (
    <>
      <PageHero eyebrow="Policies" title={title} intro={intro} />
      <article className="container-x max-w-3xl py-14">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Last updated: {updated}</p>
        <div className="prose-heritage mt-6">
          {sections.map((sec) => (
            <section key={sec.heading}>
              <h2 className="font-display">{sec.heading}</h2>
              {sec.body.map((b, i) =>
                Array.isArray(b) ? (
                  <ul key={i}>
                    {b.map((li) => (
                      <li key={li}>{li}</li>
                    ))}
                  </ul>
                ) : (
                  <p key={i}>{b.replaceAll("{freeShipping}", `₹${s.freeShippingThreshold}`).replaceAll("{shippingFee}", `₹${s.shippingFee}`)}</p>
                ),
              )}
            </section>
          ))}
          <h2 className="font-display">Contact</h2>
          <p>
            Questions about this policy? Email <a href={`mailto:${s.supportEmail}`}>{s.supportEmail}</a> or call {s.supportPhone}.
          </p>
        </div>
      </article>
    </>
  );
}
