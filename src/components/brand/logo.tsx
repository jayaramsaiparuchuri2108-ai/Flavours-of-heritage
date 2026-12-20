import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

/** Circular brand mark (uses the existing Flavours of Heritage logo artwork). */
export function LogoMark({ size = 48, className, priority }: { size?: number; className?: string; priority?: boolean }) {
  return (
    <span
      className={cn("relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-ivory ring-1 ring-line", className)}
      style={{ width: size, height: size }}
    >
      <Image src="/images/brand/logo.png" alt="" width={size * 2} height={size * 2} priority={priority} className="h-[118%] w-[118%] max-w-none object-cover" />
    </span>
  );
}

export function Logo({ className, compact }: { className?: string; compact?: boolean }) {
  return (
    <Link href="/" className={cn("group inline-flex items-center gap-3", className)} aria-label="Flavours of Heritage — home">
      <LogoMark size={compact ? 40 : 48} priority />
      <span className="leading-none">
        <span className="block font-display text-[1.45rem] font-semibold tracking-tight text-maroon sm:text-[1.6rem]">Flavours</span>
        <span className="mt-0.5 block text-[9.5px] font-semibold uppercase tracking-[0.32em] text-gold">of Heritage</span>
      </span>
    </Link>
  );
}
