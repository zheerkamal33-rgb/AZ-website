"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { Expand, Monitor, Smartphone, X } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { Reveal } from "@/components/reveal";

const screens = {
  desktop: [
    { file: "desktop-inventory", en: "Inventory", ku: "کۆگا" },
    { file: "desktop-sales", en: "Sales", ku: "فرۆشتن" },
    { file: "desktop-purchases", en: "Purchases", ku: "کڕین" },
    { file: "desktop-reports", en: "Reports", ku: "ڕاپۆرتەکان" },
  ],
  mobile: [
    { file: "mobile-checkout", en: "Checkout", ku: "تۆمارکردنی فرۆشتن" },
    { file: "mobile-inventory", en: "Stock", ku: "کۆگا" },
    { file: "mobile-sale-details", en: "Sale details", ku: "وردەکاریی فرۆشتن" },
  ],
};

type Device = keyof typeof screens;
const devices: Device[] = ["desktop", "mobile"];
const assetPath = "/work/dukan/";
const rest = "translate3d(0, 0, 0) scale(1)";
const openDuration = 650;
const closeDuration = 450;

function sourceTransform(source: HTMLElement, viewer: HTMLElement, target: HTMLElement) {
  const from = source.getBoundingClientRect();
  const to = viewer.getBoundingClientRect();
  const x = from.left + from.width / 2 - to.left - to.width / 2;
  const y = from.top + from.height / 2 - to.top - to.height / 2;
  return `translate3d(${x}px, ${y}px, 0) scale(${source.offsetWidth / target.offsetWidth})`;
}

function DukanScreen({ device, file, label, preview = false }: {
  device: Device;
  file: string;
  label: string;
  preview?: boolean;
}) {
  const desktop = device === "desktop";
  return (
    <div className={`relative overflow-hidden border border-[#63749a] shadow-[0_12px_30px_#0008] ${desktop
      ? "rounded-lg bg-[#141e30] p-1 pb-2 sm:rounded-2xl sm:p-2 sm:pb-3"
      : "rounded-[12%/5%] bg-[#0d1627] p-[3%]"}`}>
      {desktop && <div className="mx-auto mb-1 h-0.5 w-6 rounded-full bg-white/35 sm:mb-2 sm:w-10" aria-hidden="true" />}
      <Image
        key={file}
        src={`${assetPath}${file}.png`}
        alt={label}
        width={desktop ? 1440 : 780}
        height={desktop ? 1000 : 1864}
        unoptimized
        className={`h-auto w-full ${preview ? "dukan-screen" : ""} ${desktop ? "rounded-sm sm:rounded-md" : "rounded-[9%/4%]"}`}
      />
    </div>
  );
}

export function DukanProject() {
  const { lang } = useLanguage();
  const [active, setActive] = useState({ desktop: 0, mobile: 0 });
  const [viewerDevice, setViewerDevice] = useState<Device | null>(null);
  const [closing, setClosing] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const expanded = useRef<HTMLDivElement>(null);
  const animation = useRef<Animation | null>(null);
  const isKurdish = lang === "ku";
  const desktop = screens.desktop[active.desktop];
  const mobile = screens.mobile[active.mobile];
  const current = viewerDevice && screens[viewerDevice][active[viewerDevice]];
  const openLabel = isKurdish ? "گەورەکردنی وێنە" : "Enlarge screenshot";

  useLayoutEffect(() => {
    const viewer = dialog.current;
    const source = trigger.current;
    const target = expanded.current;
    if (!viewerDevice || !viewer || !source || !target) return;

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
        [{ transform: sourceTransform(source, viewer, target) }, { transform: rest }],
        { duration: openDuration, easing: "cubic-bezier(.42,0,.18,1)" },
      );
    }

    return () => {
      resize.disconnect();
      animation.current?.cancel();
      viewer.close();
      document.body.style.overflow = previousOverflow;
    };
  }, [viewerDevice]);

  function open(device: Device, source: HTMLButtonElement) {
    trigger.current = source;
    setViewerDevice(device);
  }

  function close() {
    const viewer = dialog.current;
    const source = trigger.current;
    const target = expanded.current;
    if (closing || !viewer || !source || !target) return;

    function finish() {
      viewer?.close();
      setViewerDevice(null);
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
      [{ transform }, { transform: sourceTransform(source, viewer, target) }],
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
        <div className="overflow-hidden rounded-3xl border border-white/15 bg-[#0b101b] shadow-[0_24px_72px_-38px_#000]">
          <div dir="ltr" className="grid grid-cols-[minmax(0,1fr)_22%] items-end gap-2 bg-[radial-gradient(ellipse_at_65%_6%,#243c65,transparent_72%)] px-3 pb-5 pt-8 sm:gap-5 sm:px-8 sm:pb-8 sm:pt-10 lg:gap-8 lg:px-12">
            <button
              type="button"
              aria-haspopup="dialog"
              aria-label={`${openLabel}: ${desktop[lang]}`}
              onClick={(event) => open("desktop", event.currentTarget)}
              className="group relative min-w-0 cursor-zoom-in rounded-lg outline-offset-4 focus-visible:outline-2 focus-visible:outline-teal data-[lifted]:opacity-0 sm:rounded-2xl"
              data-lifted={viewerDevice === "desktop" || undefined}
            >
              <DukanScreen device="desktop" file={desktop.file} label={desktop[lang]} preview />
              <Expand aria-hidden="true" className="absolute bottom-3 right-2 size-7 rounded-md bg-[#0b101b]/90 p-1.5 text-white transition-colors group-hover:bg-[#263a59] sm:bottom-5 sm:right-4 sm:size-9 sm:p-2" />
            </button>
            <button
              type="button"
              aria-haspopup="dialog"
              aria-label={`${openLabel}: ${mobile[lang]}`}
              onClick={(event) => open("mobile", event.currentTarget)}
              className="group relative min-w-0 cursor-zoom-in rounded-[12%/5%] outline-offset-4 focus-visible:outline-2 focus-visible:outline-teal data-[lifted]:opacity-0"
              data-lifted={viewerDevice === "mobile" || undefined}
            >
              <DukanScreen device="mobile" file={mobile.file} label={mobile[lang]} preview />
              <Expand aria-hidden="true" className="absolute bottom-2 right-1 size-6 rounded-md bg-[#0b101b]/90 p-1.5 text-white transition-colors group-hover:bg-[#263a59] sm:bottom-3 sm:right-3 sm:size-8" />
            </button>
          </div>

          <div className="grid gap-4 border-t border-white/10 bg-[#101522] p-4 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-6">
            {devices.map((device) => {
              const Icon = device === "desktop" ? Monitor : Smartphone;
              const label = device === "desktop"
                ? (isKurdish ? "کۆمپیوتەر" : "Desktop")
                : (isKurdish ? "مۆبایل" : "Mobile");
              return (
                <div key={device} role="group" aria-label={label}>
                  <p className="mb-2 flex items-center gap-2 text-sm font-medium text-white/75">
                    <Icon aria-hidden="true" className="size-4 text-[#9eb7e7]" />
                    {label}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {screens[device].map((screen, index) => (
                      <button
                        key={screen.file}
                        type="button"
                        aria-pressed={active[device] === index}
                        onClick={() => setActive((previous) => ({ ...previous, [device]: index }))}
                        className="min-h-10 cursor-pointer rounded-lg border border-white/15 px-3 text-sm text-white/75 transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-teal aria-pressed:border-[#a98745] aria-pressed:bg-[#e7bd62]/15 aria-pressed:text-[#ffe1a1]"
                      >
                        {screen[lang]}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Reveal>

      {viewerDevice && current && createPortal(<dialog
        ref={dialog}
        aria-label={current[lang]}
        onCancel={(event) => { event.preventDefault(); close(); }}
        onClick={(event) => { if (event.target === event.currentTarget) close(); }}
        className="dukan-viewer fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden border-0 bg-transparent p-0 text-white open:grid open:place-items-center"
        data-closing={closing || undefined}
      >
        <button type="button" autoFocus onClick={close} aria-label={isKurdish ? "داخستن" : "Close screenshot"} className="absolute end-4 top-3 z-10 grid size-11 cursor-pointer place-items-center rounded-full border border-white/25 bg-black/75 hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-teal sm:end-5">
          <X aria-hidden="true" className="size-5" />
        </button>
        <div ref={expanded} className="relative">
          <div className="dukan-magnified">
            <DukanScreen device={viewerDevice} file={current.file} label={current[lang]} />
          </div>
        </div>
      </dialog>, document.body)}

      <style jsx global>{`
        .dukan-magnified {
          position: absolute;
          top: 50%;
          left: 50%;
          width: var(--dukan-frame-width);
          transform: translate(-50%, -50%) scale(var(--dukan-frame-scale));
        }
        .dukan-viewer::backdrop { background: rgba(5,5,5,.82); backdrop-filter: blur(10px); }
        @media (prefers-reduced-motion: no-preference) {
          .dukan-screen { animation: dukan-enter 240ms ease-out both; }
          .dukan-viewer::backdrop { animation: dukan-shade-in ${openDuration}ms cubic-bezier(.42,0,.18,1) both; }
          .dukan-viewer[data-closing]::backdrop { animation: dukan-shade-out ${closeDuration}ms ease both; }
          @keyframes dukan-enter { from { opacity: .7; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }
          @keyframes dukan-shade-in { from { background: transparent; backdrop-filter: blur(0); } }
          @keyframes dukan-shade-out { to { background: transparent; backdrop-filter: blur(0); } }
        }
      `}</style>
    </article>
  );
}
