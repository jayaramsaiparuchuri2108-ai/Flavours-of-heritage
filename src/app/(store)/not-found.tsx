import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-x flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <p className="font-display text-8xl font-semibold text-gold/70">404</p>
      <h1 className="mt-4 font-display text-4xl">This jar seems to be empty</h1>
      <p className="mt-3 text-ink-soft">The page you&apos;re looking for doesn&apos;t exist or has moved.</p>
      <div className="mt-8 flex gap-3">
        <Link href="/" className="btn-primary">
          Go home
        </Link>
        <Link href="/shop" className="btn-outline">
          Browse the shop
        </Link>
      </div>
    </div>
  );
}
