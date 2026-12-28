"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { playSound } from "@/lib/sound";
import Image from "next/image";
import { X } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { Reveal } from "@/components/reveal";

const screens = [
  {
    device: "desktop",
    file: "desktop-inventory",
    en: "Desktop inventory",
    ku: "کۆگا لە کۆمپیوتەر",
    rotation: 0,
    position: "az-float relative z-20 w-[67%] rounded-lg sm:rounded-2xl",
  },
  {
    device: "mobile",
    file: "mobile-checkout",
    en: "Mobile checkout",
    ku: "تۆمارکردنی فرۆشتن لە مۆبایل",
    rotation: -9,
    position: "az-float-slow absolute left-[2.5%] top-[49%] z-10 w-[21%] -translate-y-1/2 -rotate-[9deg] rounded-[12%/5%]",
  },
  {
    device: "mobile",
    file: "mobile-sale-details",
    en: "Mobile sale details",
    ku: "وردەکاریی فرۆشتن لە مۆبایل",
    rotation: 9,
    position: "az-float-slow absolute right-[2.5%] top-[53%] z-10 w-[21%] -translate-y-1/2 rotate-[9deg] rounded-[12%/5%]",
  },
] as const;

type Screen = (typeof screens)[number];
const assetPath = "/work/dukan/";
const rest = "translate3d(0, 0, 0) rotate(0deg) scale(1)";
const openDuration = 650;
const closeDuration = 450;

function sourceTransform(source: HTMLElement, viewer: HTMLElement, target: HTMLElement, rotation: number) {
  const from = source.getBoundingClientRect();
  const to = viewer.getBoundingClientRect();
  const x = from.left + from.width / 2 - to.left - to.width / 2;
  const y = from.top + from.height / 2 - to.top - to.height / 2;
  return `translate3d(${x}px, ${y}px, 0) rotate(${rotation}deg) scale(${source.offsetWidth / target.offsetWidth})`;
}

function DukanScreen({ screen, label }: {
  screen: Screen;
  label: string;
}) {
  const desktop = screen.device === "desktop";
  return (
    <div className={`relative overflow-hidden border border-[#63749a] shadow-[0_12px_30px_#0008] ${desktop
      ? "rounded-lg bg-[#141e30] p-1 pb-2 sm:rounded-2xl sm:p-2 sm:pb-3"
      : "rounded-[12%/5%] bg-[#0d1627] p-[3%]"}`}>
      {desktop && <div className="mx-auto mb-1 h-0.5 w-6 rounded-full bg-white/35 sm:mb-2 sm:w-10" aria-hidden="true" />}
      <Image
        src={`${assetPath}${screen.file}.png`}
        alt={label}
        width={desktop ? 1440 : 780}
        height={desktop ? 1000 : 1864}
        unoptimized
        className={`h-auto w-full ${desktop ? "rounded-sm sm:rounded-md" : "rounded-[9%/4%]"}`}
      />
    </div>
  );
}

export function DukanProject() {
  const { lang } = useLanguage();
  const [current, setCurrent] = useState<Screen | null>(null);
  const [closing, setClosing] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const expanded = useRef<HTMLDivElement>(null);
  const animation = useRef<Animation | null>(null);
  const isKurdish = lang === "ku";
  const openLabel = isKurdish ? "گەورەکردنی وێنە" : "Enlarge screenshot";

  useLayoutEffect(() => {
    const viewer = dialog.current;
    const source = trigger.current;
    const target = expanded.current;
    if (!current || !viewer || !source || !target) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    viewer.showModal();

    const fit = () => {
      const width = source.offsetWidth;
      const height = source.offsetHeight;
      const scale = Math.min(viewer.clientWidth * 0.94 / width, viewer.clientHeight * 0.82 / height);
      target.style.width = `${width * scale}px`;
      target.style.height = `${height * scale}px`;
      target.style.setProperty("--dukan-frame-width", `${width}px`);
      target.style.setProperty("--dukan-frame-scale", String(scale));
    };
    fit();

    const resize = new ResizeObserver(fit);
    resize.observe(source);
    resize.observe(viewer);

    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      animation.current = target.animate(
        [{ transform: sourceTransform(source, viewer, target, current.rotation) }, { transform: rest }],
        { duration: openDuration, easing: "cubic-bezier(.42,0,.18,1)" },
      );
    }

    return () => {
      resize.disconnect();
      animation.current?.cancel();
      viewer.close();
      document.body.style.overflow = previousOverflow;
    };
  }, [current]);

  function open(screen: Screen, source: HTMLButtonElement) {
    trigger.current = source;
    setCurrent(screen);
  }

  function close() {
    const viewer = dialog.current;
    const source = trigger.current;
    const target = expanded.current;
    if (closing || !current || !viewer || !source || !target) return;
    playSound("close");

    function finish() {
      viewer?.close();
      setCurrent(null);
      setClosing(false);
      source?.focus({ preventScroll: true });
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finish();
      return;
    }

    setClosing(true);
    const transform = getComputedStyle(target).transform;
    animation.current?.cancel();
    animation.current = target.animate(
      [{ transform }, { transform: sourceTransform(source, viewer, target, current.rotation) }],
      { duration: closeDuration, easing: "cubic-bezier(.42,0,.28,1)", fill: "forwards" },
    );
    animation.current.onfinish = finish;
  }

  return (
    <article id="dukan" aria-labelledby="dukan-title" className="mt-24 scroll-mt-24 border-t border-white/10 pt-16 sm:mt-28 lg:pt-20">
      <Reveal className="mb-8 max-w-2xl sm:mb-10">
        <p className="text-xs font-medium tracking-wide text-teal uppercase">
          {isKurdish ? "بەڕێوەبردنی دوکان" : "Retail management"}
        </p>
        <h3 id="dukan-title" className="mt-3 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
          {isKurdish ? "دوکان" : "Dukan"}
        </h3>
        <p className="mt-4 text-sm leading-relaxed text-white/75 sm:text-base">
          {isKurdish
            ? "سیستەمێک بۆ دوکانی پێڵاو و جانتا، بۆ تۆمارکردنی فرۆشتن و کڕین، بەدواداچوونی کۆگا و بینینی قازانجی دوکان لە کۆمپیوتەر و مۆبایل."
            : "A system for shoe and bag shops to record sales and purchases, track stock, and see shop profits from a computer or phone."}
        </p>
      </Reveal>

      <Reveal delayMs={80}>
        <div data-viewing={!!current || undefined} dir="ltr" className="dukan-stage relative isolate mx-auto flex w-full max-w-5xl items-center justify-center py-8 sm:py-14">
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-[4%] inset-y-0 bg-[radial-gradient(ellipse_at_center,#233d67_0%,transparent_70%)] opacity-45" />
          {screens.map((screen) => (
            <button
              key={screen.file}
              type="button"
              data-sound="open"
              aria-haspopup="dialog"
              aria-label={`${openLabel}: ${screen[lang]}`}
              onClick={(event) => open(screen, event.currentTarget)}
              className={`dukan-trigger min-w-0 cursor-zoom-in outline-offset-4 focus-visible:outline-2 focus-visible:outline-teal data-[lifted]:opacity-0 ${screen.position}`}
              data-lifted={current === screen || undefined}
            >
              <DukanScreen screen={screen} label={screen[lang]} />
            </button>
          ))}
        </div>
      </Reveal>

      {current && createPortal(<dialog
        ref={dialog}
        aria-label={current[lang]}
        onCancel={(event) => { event.preventDefault(); close(); }}
        onClick={(event) => { if (event.target === event.currentTarget) close(); }}
        className="dukan-viewer fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden border-0 bg-transparent p-0 text-white open:grid open:place-items-center"
        data-closing={closing || undefined}
      >
        <button type="button" data-sound="none" autoFocus onClick={close} aria-label={isKurdish ? "داخستن" : "Close screenshot"} className="absolute end-4 top-3 z-10 grid size-11 cursor-pointer place-items-center rounded-full border border-white/25 bg-black/75 hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-teal sm:end-5">
          <X aria-hidden="true" className="size-5" />
        </button>
        <div ref={expanded} className="relative">
          <div className="dukan-magnified">
            <DukanScreen screen={current} label={current[lang]} />
          </div>
        </div>
      </dialog>, document.body)}

      <style jsx global>{`
        .dukan-stage[data-viewing] .dukan-trigger { animation-play-state: paused; }
        .dukan-magnified {
          position: absolute;
          top: 50%;
          left: 50%;
          width: var(--dukan-frame-width);
          transform: translate(-50%, -50%) scale(var(--dukan-frame-scale));
        }
        .dukan-viewer::backdrop { background: rgba(5,5,5,.82); backdrop-filter: blur(10px); }
        @media (prefers-reduced-motion: no-preference) {
          .dukan-viewer::backdrop { animation: dukan-shade-in ${openDuration}ms cubic-bezier(.42,0,.18,1) both; }
          .dukan-viewer[data-closing]::backdrop { animation: dukan-shade-out ${closeDuration}ms ease both; }
          @keyframes dukan-shade-in { from { background: transparent; backdrop-filter: blur(0); } }
          @keyframes dukan-shade-out { to { background: transparent; backdrop-filter: blur(0); } }
        }
      `}</style>
    </article>
  );
}
