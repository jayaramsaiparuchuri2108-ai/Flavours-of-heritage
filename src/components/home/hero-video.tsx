"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, Leaf, ShieldCheck, Truck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Props = { videoUrl: string; imageUrl: string; eyebrow: string; title: string; subtitle: string };

export function HeroVideo({ videoUrl, imageUrl, eyebrow, title, subtitle }: Props) {
  const ref = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const reduce = useReducedMotion();
  const [videoReady, setVideoReady] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const bgY = useTransform(scrollYProgress, [0, 1], reduce ? ["0%", "0%"] : ["0%", "18%"]);
  const contentY = useTransform(scrollYProgress, [0, 1], reduce ? ["0%", "0%"] : ["0%", "30%"]);
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, 0]);

  useEffect(() => {
    if (reduce) videoRef.current?.pause();
  }, [reduce]);

  const words = title.split(" ");

  return (
    <section ref={ref} className="relative isolate flex min-h-[88svh] items-end overflow-hidden bg-ink text-cream sm:min-h-[92svh]">
      <motion.div className="absolute inset-0 -z-10" style={{ y: bgY, willChange: "transform" }}>
        <Image src={imageUrl} alt="" fill priority sizes="100vw" className="scale-110 object-cover" />
        {videoUrl && !videoFailed && (
          <video
            ref={videoRef}
            className="absolute inset-0 h-full w-full scale-110 object-cover transition-opacity duration-1000"
            style={{ opacity: videoReady ? 1 : 0 }}
            autoPlay={!reduce}
            muted
            loop
            playsInline
            preload="metadata"
            poster={imageUrl}
            onCanPlay={() => setVideoReady(true)}
            onError={() => setVideoFailed(true)}
            aria-hidden
          >
            <source src={videoUrl} type="video/mp4" onError={() => setVideoFailed(true)} />
          </video>
        )}
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(36,22,18,0.35)_0%,rgba(36,22,18,0.25)_35%,rgba(36,22,18,0.85)_100%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(80%_60%_at_15%_85%,rgba(122,28,36,0.65),transparent_70%)]" />
      </motion.div>

      <motion.div style={{ y: contentY, opacity: fade }} className="container-x relative pb-16 pt-28 sm:pb-24">
        <motion.p className="eyebrow !text-gold-soft" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.7 }}>
          {eyebrow}
        </motion.p>
        <h1 className="mt-5 max-w-4xl font-display text-[2.8rem] font-medium leading-[1.02] sm:text-7xl lg:text-[5.4rem]">
          {words.map((w, i) => (
            <span key={i} className="inline-block overflow-hidden pb-1 align-bottom">
              <motion.span
                className="inline-block"
                initial={{ y: reduce ? 0 : "105%", opacity: reduce ? 0 : 1 }}
                animate={{ y: "0%", opacity: 1 }}
                transition={{ delay: 0.4 + i * 0.06, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              >
                {w === "taste," || w === "taste" ? <em className="text-gold-soft">{w}</em> : w}
                {i < words.length - 1 ? "\u00A0" : ""}
              </motion.span>
            </span>
          ))}
        </h1>
        <motion.p className="mt-6 max-w-xl text-base leading-relaxed text-cream/85 sm:text-lg" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9, duration: 0.8 }}>
          {subtitle}
        </motion.p>
        <motion.div className="mt-9 flex flex-wrap gap-3" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.05, duration: 0.8 }}>
          <Link href="/shop" className="btn-gold group !px-7 !py-3.5 text-[15px]">
            Shop the pantry
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Link>
          <Link href="#heritage-box" className="btn-ghost-light !px-7 !py-3.5 text-[15px]">
            Build a heritage box
          </Link>
        </motion.div>
        <motion.ul className="mt-12 flex flex-wrap gap-x-8 gap-y-3 text-sm text-cream/80" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.3 }}>
          <li className="flex items-center gap-2">
            <Leaf className="h-4 w-4 text-gold-soft" aria-hidden /> No preservatives · Cold-pressed oils
          </li>
          <li className="flex items-center gap-2">
            <Truck className="h-4 w-4 text-gold-soft" aria-hidden /> Pan-India delivery · COD
          </li>
          <li className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-gold-soft" aria-hidden /> Leak-proof, food-grade packing
          </li>
        </motion.ul>
      </motion.div>

      <motion.div aria-hidden className="absolute bottom-6 right-6 hidden h-12 w-7 justify-center rounded-full border border-cream/40 pt-2 sm:flex" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.8 }}>
        <motion.span className="h-2 w-1 rounded-full bg-cream" animate={reduce ? {} : { y: [0, 14, 0], opacity: [1, 0.2, 1] }} transition={{ duration: 1.8, repeat: Infinity }} />
      </motion.div>
    </section>
  );
}
