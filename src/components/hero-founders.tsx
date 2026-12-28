"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/components/language-provider";
import { createFounderMotion, CROSSED_X, VIEW, type FounderMotion } from "@/lib/founder-motion";

const HEIGHT = 1200;
const SWITCH_MS = 10_000;
const MOVE_MS = 1500;

/**
 * Each founder in his own pose and in the other's. `offset` lines the second
 * drawing up with the first at the neck and `origin` is the left edge of his
 * own drawing in the motion's coordinates, both in source-image pixels.
 */
const founders = [
  {
    name: "red",
    own: { src: "/team/founder-red.webp", width: 392 },
    swapped: { src: "/team/founder-red-swapped.webp", width: 422, offset: CROSSED_X },
    origin: 0,
    delay: "0.35s",
  },
  {
    name: "black",
    own: { src: "/team/founder-black.webp", width: 422 },
    swapped: { src: "/team/founder-black-swapped.webp", width: 392, offset: -CROSSED_X },
    origin: CROSSED_X,
    delay: "0.55s",
  },
] as const;

// Only seen without WebGL or with reduced motion: the new drawing fades in over the old one.
const fade = (shown: boolean) =>
  `select-none transition-opacity duration-500 ease-in-out ${shown ? "opacity-100" : "opacity-0 delay-300"}`;

/**
 * The two illustrated founders in the hero. Every ten seconds they move into
 * each other's pose: one folds his arms while the other gives a thumbs-up.
 */
export function HeroFounders() {
  const { lang } = useLanguage();
  const canvases = useRef<(HTMLCanvasElement | null)[]>([null, null]);
  const [swapped, setSwapped] = useState(false);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mount = new AbortController();
    const surfaces = canvases.current.slice() as HTMLCanvasElement[];
    let motions: FounderMotion[] = [];
    let target = 0;
    let progress = 0;
    let frame = 0;
    let last = 0;

    // Red starts with the thumbs-up (0) and Black with crossed arms (1).
    const draw = () => motions.forEach((motion, i) => motion.draw(i === 0 ? progress : 1 - progress));
    const tick = (now: number) => {
      const step = Math.min(now - last, 50) / MOVE_MS;
      last = now;
      progress = target > progress ? Math.min(target, progress + step) : Math.max(target, progress - step);
      draw();
      frame = progress === target ? 0 : requestAnimationFrame(tick);
    };
    const timer = setInterval(() => {
      target = 1 - target;
      setSwapped(target === 1);
      if (!motions.length || reduced.matches) {
        progress = target;
        draw();
      } else if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    }, SWITCH_MS);

    const resize = new ResizeObserver(draw);
    const onMotion = () => setLive(motions.length > 0 && !reduced.matches);
    const onLost = () => {
      motions = [];
      setLive(false);
    };
    Promise.all(founders.map(({ name }, i) => createFounderMotion(surfaces[i], name, mount.signal)))
      .then((built) => {
        if (mount.signal.aborted) return built.forEach((motion) => motion.dispose());
        motions = built;
        progress = target;
        draw();
        surfaces.forEach((canvas) => {
          resize.observe(canvas);
          canvas.addEventListener("webglcontextlost", onLost);
        });
        onMotion();
      })
      .catch(() => { /* keep the plain drawings, which fade instead */ });
    reduced.addEventListener("change", onMotion);

    return () => {
      mount.abort();
      clearInterval(timer);
      cancelAnimationFrame(frame);
      resize.disconnect();
      reduced.removeEventListener("change", onMotion);
      surfaces.forEach((canvas) => canvas.removeEventListener("webglcontextlost", onLost));
      motions.forEach((motion) => motion.dispose());
    };
  }, []);

  return (
    <figure
      role="img"
      aria-label={lang === "ku" ? "Zheer و Armand، وەک کارەکتەری کارتۆنی" : "Zheer and Armand, illustrated"}
      className="az-stage relative order-1 mx-auto flex h-[clamp(12.5rem,30svh,17rem)] w-full items-end justify-center gap-[3%] sm:h-[clamp(18rem,40svh,24rem)] lg:order-2 lg:h-[clamp(26rem,66svh,34rem)]"
    >
      <div className="pointer-events-none absolute inset-x-[8%] bottom-[8%] top-[18%] rounded-[50%] bg-teal/25 blur-3xl" aria-hidden />
      <div className="pointer-events-none absolute inset-x-[10%] bottom-0 h-[7%] rounded-[50%] bg-[radial-gradient(closest-side,rgba(231,189,98,0.35),transparent)]" aria-hidden />
      {founders.map(({ name, own, swapped: other, origin, delay }, i) => (
        <div key={name} className="az-founder-enter relative h-full" style={{ animationDelay: delay }}>
          <div className="absolute inset-x-[8%] -bottom-[1.5%] h-[4%] rounded-[50%] bg-black/70 opacity-75 blur-[6px]" aria-hidden />
          <div className={`relative h-full ${live ? "invisible" : ""}`}>
            <Image
              src={own.src}
              alt=""
              width={own.width}
              height={HEIGHT}
              priority
              quality={90}
              sizes="(max-width: 1024px) 40vw, 220px"
              className={`h-full w-auto ${fade(!swapped)}`}
              draggable={false}
            />
            <Image
              src={other.src}
              alt=""
              width={other.width}
              height={HEIGHT}
              loading="eager"
              quality={90}
              sizes="(max-width: 1024px) 40vw, 220px"
              className={`absolute top-0 h-full max-w-none ${fade(swapped)}`}
              style={{ left: `${(other.offset / own.width) * 100}%`, width: `${(other.width / own.width) * 100}%` }}
              draggable={false}
            />
          </div>
          <canvas
            ref={(element) => { canvases.current[i] = element; }}
            className={`pointer-events-none absolute max-w-none ${live ? "" : "invisible"}`}
            style={{
              left: `${((VIEW.x - origin) / own.width) * 100}%`,
              top: `${(VIEW.y / HEIGHT) * 100}%`,
              width: `${(VIEW.width / own.width) * 100}%`,
              height: `${(VIEW.height / HEIGHT) * 100}%`,
            }}
            aria-hidden
          />
        </div>
      ))}
    </figure>
  );
}
