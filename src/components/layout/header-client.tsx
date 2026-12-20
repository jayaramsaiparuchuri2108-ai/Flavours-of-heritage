"use client";

import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "framer-motion";
import { ChevronDown, LayoutDashboard, Loader2, Menu, Package, Search, ShoppingBag, UserRound, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useCart } from "@/components/cart/cart-context";
import { cn, formatINR } from "@/lib/utils";

type Cat = { slug: string; name: string; image: string; description: string };

export function HeaderShell({ children }: { children: React.ReactNode }) {
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  useMotionValueEvent(scrollY, "change", (v) => setScrolled(v > 12));
  return (
    <header
      className={cn(
        "sticky top-0 z-30 border-b transition-[background-color,box-shadow,border-color] duration-300",
        scrolled ? "border-line bg-cream/90 shadow-[0_10px_30px_-20px_rgba(36,22,18,0.45)] backdrop-blur-md" : "border-transparent bg-cream",
      )}
    >
      {children}
    </header>
  );
}

export function CategoriesMenu({ categories }: { categories: Cat[] }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1 rounded-full px-3 py-2 text-[13.5px] font-semibold text-ink/85 transition hover:text-maroon"
      >
        Categories
        <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            id={id}
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
            className="absolute left-1/2 top-full z-40 w-[640px] -translate-x-1/2 pt-3"
          >
            <div className="card grid grid-cols-2 gap-1 p-3">
              {categories.map((c) => (
                <Link key={c.slug} href={`/shop?category=${c.slug}`} className="group flex items-center gap-3 rounded-2xl p-2.5 transition hover:bg-sand">
                  <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-sand">
                    {c.image && <Image src={c.image} alt="" fill sizes="56px" className="object-cover transition duration-500 group-hover:scale-110" />}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-display text-lg font-semibold text-ink group-hover:text-maroon">{c.name}</span>
                    <span className="line-clamp-1 text-xs text-ink-muted">{c.description}</span>
                  </span>
                </Link>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function BagButton() {
  const { count, open, hydrated } = useCart();
  return (
    <button
      type="button"
      onClick={open}
      aria-label={`Open bag, ${count} item${count === 1 ? "" : "s"}`}
      className="relative inline-flex h-10 items-center gap-2 rounded-full bg-maroon pl-3 pr-3.5 text-sm font-semibold text-cream transition hover:bg-maroon-deep active:scale-95"
    >
      <ShoppingBag className="h-[18px] w-[18px]" aria-hidden />
      <span className="hidden sm:inline">Bag</span>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={hydrated ? count : "x"}
          initial={{ scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.4, opacity: 0 }}
          transition={{ type: "spring", stiffness: 500, damping: 22 }}
          className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1 text-[11px] font-bold text-ink"
        >
          {hydrated ? count : 0}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}

/* ----------------------------- Search ----------------------------- */

type SearchHit = { slug: string; name: string; category: string; image: string; price: number };

export function SearchButton() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const typing = target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable;
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search products"
        className="inline-flex h-10 w-10 items-center justify-center rounded-full text-ink transition hover:bg-sand"
      >
        <Search className="h-[19px] w-[19px]" aria-hidden />
      </button>
      <SearchModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}

function SearchModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (!open) return;
    setTimeout(() => inputRef.current?.focus(), 50);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const ctrl = new AbortController();
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: ctrl.signal });
        const data = (await res.json()) as { results: SearchHit[] };
        setHits(data.results ?? []);
        setActive(0);
      } catch {
        /* aborted */
      } finally {
        setLoading(false);
      }
    }, 180);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q, open]);

  const go = (slug: string) => {
    onClose();
    router.push(`/products/${slug}`);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[60] flex items-start justify-center p-4 pt-[10vh]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <button type="button" aria-label="Close search" className="absolute inset-0 bg-ink/50 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Search products"
            initial={{ y: -16, scale: 0.97, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: -10, scale: 0.98, opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            className="relative w-full max-w-2xl overflow-hidden rounded-3xl bg-ivory shadow-2xl ring-1 ring-line"
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (hits[active]) go(hits[active].slug);
                else if (q.trim()) {
                  onClose();
                  router.push(`/shop?q=${encodeURIComponent(q.trim())}`);
                }
              }}
              className="flex items-center gap-3 border-b border-line px-5"
            >
              <Search className="h-5 w-5 text-ink-muted" aria-hidden />
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setActive((a) => Math.min(a + 1, hits.length - 1));
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setActive((a) => Math.max(a - 1, 0));
                  }
                }}
                placeholder="Search avakaya, gongura, karam podi, ariselu…"
                className="h-16 flex-1 bg-transparent text-base text-ink placeholder:text-ink-muted focus:outline-none"
                aria-label="Search query"
              />
              {loading ? <Loader2 className="h-4 w-4 animate-spin text-ink-muted" aria-hidden /> : null}
              <button type="button" onClick={onClose} className="rounded-full p-2 text-ink-muted hover:bg-sand" aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </form>
            <div className="max-h-[60vh] overflow-y-auto p-2">
              {!q && <p className="px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-ink-muted">Popular right now</p>}
              {hits.length === 0 && !loading && q && <p className="px-4 py-10 text-center text-sm text-ink-muted">No products match “{q}”. Try “pickle” or “podi”.</p>}
              <ul>
                {hits.map((h, i) => (
                  <li key={h.slug}>
                    <button
                      type="button"
                      onMouseEnter={() => setActive(i)}
                      onClick={() => go(h.slug)}
                      className={cn("flex w-full items-center gap-4 rounded-2xl p-2.5 text-left transition", i === active ? "bg-sand" : "hover:bg-sand/60")}
                    >
                      <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-sand">
                        {h.image && <Image src={h.image} alt="" fill sizes="56px" className="object-cover" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold text-ink">{h.name}</span>
                        <span className="text-xs text-ink-muted">{h.category}</span>
                      </span>
                      <span className="text-sm font-semibold text-maroon">from {formatINR(h.price)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* --------------------------- Mobile menu --------------------------- */

export function MobileMenu({
  categories,
  nav,
  signedIn,
  isAdmin,
}: {
  categories: Cat[];
  nav: { href: string; label: string }[];
  signedIn: boolean;
  isAdmin: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const pathname = usePathname();
  useEffect(() => setMounted(true), []);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    // Lets page-level UI (the floating WhatsApp button) step aside while the drawer is open.
    if (open) document.documentElement.setAttribute("data-menu-open", "");
    else document.documentElement.removeAttribute("data-menu-open");
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.removeAttribute("data-menu-open");
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="-ml-2 inline-flex h-10 w-10 items-center justify-center rounded-full text-ink hover:bg-sand xl:hidden"
        aria-label="Open menu"
      >
        <Menu className="h-5 w-5" />
      </button>
      {/* Portalled to <body>: inside the sticky header it was trapped in the header's stacking
          context, so the announcement bar and WhatsApp button could paint over it. */}
      {mounted &&
        createPortal(
      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-[80] xl:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <button type="button" aria-label="Close menu" className="absolute inset-0 bg-ink/50 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
            <motion.nav
              aria-label="Mobile"
              className="absolute inset-y-0 left-0 flex w-[86%] max-w-sm flex-col overflow-y-auto bg-cream shadow-2xl"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 32 }}
            >
              <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-cream px-5 py-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
                <span className="font-display text-2xl font-semibold text-maroon">Menu</span>
                <button type="button" onClick={() => setOpen(false)} className="-mr-2 inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-sand" aria-label="Close menu">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <ul className="px-3 py-3">
                {nav.map((n) => (
                  <li key={n.href}>
                    <Link href={n.href} className="block rounded-xl px-3 py-3 text-[15px] font-semibold text-ink hover:bg-sand">
                      {n.label}
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="eyebrow px-6 pt-2">Categories</p>
              <ul className="grid grid-cols-2 gap-2 px-5 py-3">
                {categories.map((c) => (
                  <li key={c.slug}>
                    <Link href={`/shop?category=${c.slug}`} className="flex flex-col items-center gap-2 rounded-2xl bg-ivory p-3 text-center ring-1 ring-line">
                      <span className="relative h-14 w-14 overflow-hidden rounded-full bg-sand">
                        {c.image && <Image src={c.image} alt="" fill sizes="56px" className="object-cover" />}
                      </span>
                      <span className="text-xs font-semibold text-ink">{c.name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="mt-auto space-y-2 border-t border-line p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
                {signedIn ? (
                  <>
                    <Link href="/orders" className="btn-outline w-full">
                      <Package className="h-4 w-4" /> My Orders
                    </Link>
                    {isAdmin && (
                      <Link href="/admin" className="btn w-full bg-ink text-cream">
                        <LayoutDashboard className="h-4 w-4" /> Admin dashboard
                      </Link>
                    )}
                  </>
                ) : (
                  <Link href="/sign-in" className="btn-primary w-full">
                    <UserRound className="h-4 w-4" /> Sign in / Create account
                  </Link>
                )}
              </div>
            </motion.nav>
          </motion.div>
        )}
      </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
