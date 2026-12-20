"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

export function AnnouncementBar({ messages }: { messages: string[] }) {
  const list = messages.filter(Boolean);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const go = useCallback((dir: 1 | -1) => setIndex((i) => (i + dir + list.length) % list.length), [list.length]);

  useEffect(() => {
    if (paused || list.length < 2) return;
    const t = setInterval(() => go(1), 4500);
    return () => clearInterval(t);
  }, [paused, go, list.length]);

  if (list.length === 0) return null;

  return (
    <div
      className="relative z-20 bg-maroon-deep text-cream"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="container-x flex h-9 items-center justify-between gap-2">
        <button type="button" onClick={() => go(-1)} aria-label="Previous announcement" className="-ml-2 rounded-full p-2.5 text-cream/70 transition hover:bg-cream/10 hover:text-cream">
          <ChevronLeft className="h-4 w-4" />
        </button>
        <div className="relative h-full flex-1 overflow-hidden text-center" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={index}
              className="absolute inset-0 flex items-center justify-center truncate px-2 text-[12px] font-medium tracking-wide sm:text-[13px]"
              initial={{ y: 14, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -14, opacity: 0 }}
              transition={{ duration: 0.35 }}
            >
              <span className="mr-2 text-gold-soft" aria-hidden>
                ✦
              </span>
              {list[index]}
            </motion.p>
          </AnimatePresence>
        </div>
        <button type="button" onClick={() => go(1)} aria-label="Next announcement" className="-mr-2 rounded-full p-2.5 text-cream/70 transition hover:bg-cream/10 hover:text-cream">
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
