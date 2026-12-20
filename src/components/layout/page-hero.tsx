import { Reveal } from "@/components/motion/reveal";

export function PageHero({ eyebrow, title, intro, children }: { eyebrow: string; title: string; intro?: string; children?: React.ReactNode }) {
  return (
    <section className="relative overflow-hidden border-b border-line bg-sand/60">
      <div aria-hidden className="grain absolute inset-0 opacity-70" />
      <div aria-hidden className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-[radial-gradient(circle,rgba(200,138,43,0.25),transparent_65%)]" />
      <div className="container-x relative py-14 sm:py-20">
        <Reveal>
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="mt-3 max-w-3xl font-display text-5xl font-medium leading-[1.02] text-ink sm:text-6xl">{title}</h1>
          {intro && <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-soft sm:text-lg">{intro}</p>}
          {children}
        </Reveal>
      </div>
    </section>
  );
}
