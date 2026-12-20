"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Image from "next/image";
import { useEffect, useState } from "react";

const KEY = "foh-preloader-seen";

/**
 * Session-only splash: deep maroon → espresso field, logo mark with a warm gold/saffron
 * radial glow pulse, then a curtain wipe upward into the storefront.
 */
export function BrandPreloader() {
  const reduce = useReducedMotion();
  const [show, setShow] = useState<boolean | null>(null);

  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem(KEY) === "1";
    } catch {
      seen = true;
    }
    if (seen) {
      setShow(false);
      return;
    }
    setShow(true);
    try {
      sessionStorage.setItem(KEY, "1");
    } catch {
      /* ignore */
    }
    const t = setTimeout(() => setShow(false), reduce ? 600 : 2300);
    return () => clearTimeout(t);
  }, [reduce]);

  useEffect(() => {
    if (show) document.documentElement.style.overflow = "hidden";
    else document.documentElement.style.overflow = "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [show]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="preloader"
          role="status"
          aria-label="Loading Flavours of Heritage"
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden"
          style={{ background: "radial-gradient(120% 90% at 50% 40%, #7A1C24 0%, #4A0E14 55%, #241612 100%)" }}
          initial={{ clipPath: "inset(0% 0% 0% 0%)" }}
          exit={reduce ? { opacity: 0 } : { clipPath: "inset(0% 0% 100% 0%)" }}
          transition={{ duration: reduce ? 0.3 : 0.9, ease: [0.76, 0, 0.24, 1] }}
        >
          <motion.div
            aria-hidden
            className="absolute h-[60vmin] w-[60vmin] rounded-full"
            style={{ background: "radial-gradient(circle, rgba(232,111,36,0.55) 0%, rgba(200,138,43,0.25) 40%, transparent 70%)", willChange: "transform, opacity" }}
            initial={{ scale: 0.6, opacity: 0 }}
            animate={reduce ? { opacity: 0.6 } : { scale: [0.7, 1.15, 0.95, 1.1], opacity: [0, 0.9, 0.6, 0.85] }}
            transition={{ duration: 2, ease: "easeInOut" }}
          />
          <div className="relative flex flex-col items-center">
            <motion.div
              className="relative h-32 w-32 overflow-hidden rounded-full bg-cream shadow-[0_0_80px_-10px_rgba(232,111,36,0.8)] ring-2 ring-gold/60 sm:h-40 sm:w-40"
              initial={reduce ? { opacity: 0 } : { scale: 0.4, opacity: 0, rotate: -25 }}
              animate={reduce ? { opacity: 1 } : { scale: 1, opacity: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 120, damping: 14, delay: 0.15 }}
            >
              <Image src="/images/brand/logo.png" alt="" fill sizes="160px" priority className="scale-[1.18] object-cover" />
            </motion.div>
            <motion.p
              className="mt-7 font-display text-3xl text-cream sm:text-4xl"
              initial={{ opacity: 0, y: reduce ? 0 : 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.55, duration: 0.7 }}
            >
              Flavours of Heritage
            </motion.p>
            <motion.div
              className="mt-3 h-px w-40 origin-left bg-gradient-to-r from-transparent via-gold to-transparent"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ delay: 0.8, duration: 0.9 }}
            />
            <motion.p
              className="mt-3 text-[10px] font-semibold uppercase tracking-[0.4em] text-gold-soft"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1 }}
            >
              Pickles · Podis · Sweets
            </motion.p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
