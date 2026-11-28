"use client";

import { useRef, useState } from "react";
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

export function DukanProject() {
  const { lang } = useLanguage();
  const [active, setActive] = useState({ desktop: 0, mobile: 0 });
  const [viewerDevice, setViewerDevice] = useState<Device>("desktop");
  const dialog = useRef<HTMLDialogElement>(null);
  const isKurdish = lang === "ku";
  const desktop = screens.desktop[active.desktop];
  const mobile = screens.mobile[active.mobile];
  const current = screens[viewerDevice][active[viewerDevice]];
  const openLabel = isKurdish ? "گەورەکردنی وێنە" : "Enlarge screenshot";

  function open(device: Device) {
    setViewerDevice(device);
    dialog.current?.showModal();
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
              onClick={() => open("desktop")}
              className="group relative min-w-0 cursor-zoom-in overflow-hidden rounded-lg border border-[#63749a] bg-[#141e30] p-1 pb-2 shadow-[0_12px_30px_#0008] outline-offset-4 focus-visible:outline-2 focus-visible:outline-teal sm:rounded-2xl sm:p-2 sm:pb-3"
            >
              <div className="mx-auto mb-1 h-0.5 w-6 rounded-full bg-white/35 sm:mb-2 sm:w-10" aria-hidden="true" />
              <Image key={desktop.file} src={`${assetPath}${desktop.file}.png`} alt={desktop[lang]} width={1440} height={1000} sizes="(max-width: 760px) 72vw, (max-width: 1200px) 68vw, 840px" className="dukan-screen h-auto w-full rounded-sm sm:rounded-md" />
              <Expand aria-hidden="true" className="absolute bottom-3 right-2 size-7 rounded-md bg-[#0b101b]/90 p-1.5 text-white transition-colors group-hover:bg-[#263a59] sm:bottom-5 sm:right-4 sm:size-9 sm:p-2" />
            </button>
            <button
              type="button"
              aria-haspopup="dialog"
              aria-label={`${openLabel}: ${mobile[lang]}`}
              onClick={() => open("mobile")}
              className="group relative min-w-0 cursor-zoom-in overflow-hidden rounded-[12%/5%] border border-[#63749a] bg-[#0d1627] p-[3%] shadow-[0_12px_30px_#0008] outline-offset-4 focus-visible:outline-2 focus-visible:outline-teal"
            >
              <Image key={mobile.file} src={`${assetPath}${mobile.file}.png`} alt={mobile[lang]} width={780} height={1864} sizes="(max-width: 1200px) 22vw, 240px" className="dukan-screen h-auto w-full rounded-[9%/4%]" />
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

      <dialog
        ref={dialog}
        aria-labelledby="dukan-viewer-title"
        onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
        className="dukan-viewer fixed inset-0 m-auto max-h-[94dvh] max-w-[96vw] overflow-auto rounded-2xl border border-white/20 bg-[#0b101b] p-3 text-white shadow-2xl backdrop:bg-black/85 backdrop:backdrop-blur-sm sm:p-4"
      >
        <div className="mb-3 flex items-center justify-between gap-5">
          <p id="dukan-viewer-title" className="text-sm font-medium">{current[lang]}</p>
          <button type="button" onClick={() => dialog.current?.close()} aria-label={isKurdish ? "داخستن" : "Close screenshot"} className="grid size-10 cursor-pointer place-items-center rounded-full border border-white/20 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-teal">
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>
        <Image
          src={`${assetPath}${current.file}.png`}
          alt={current[lang]}
          width={viewerDevice === "desktop" ? 1440 : 780}
          height={viewerDevice === "desktop" ? 1000 : 1864}
          unoptimized
          className="mx-auto block h-auto max-h-[76dvh] w-auto max-w-full rounded-lg object-contain"
        />
      </dialog>

      <style jsx global>{`
        @media (prefers-reduced-motion: no-preference) {
          .dukan-screen, .dukan-viewer[open] { animation: dukan-enter 240ms ease-out both; }
          @keyframes dukan-enter { from { opacity: .7; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }
        }
      `}</style>
    </article>
  );
}
