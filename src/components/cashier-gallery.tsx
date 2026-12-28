"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { playSound } from "@/lib/sound";
import { useLanguage } from "@/components/language-provider";
import { LaptopFrame } from "@/components/device-frames";

const screens = [
  { src: "/work/cashier/kurdish/WebP/02-checkout.webp", alt: "Checkout", ku: "فرۆشتن" },
  { src: "/work/cashier/kurdish/WebP/03-products.webp", alt: "Products", ku: "کاڵاکان" },
  { src: "/work/cashier/kurdish/WebP/04-analysis.webp", alt: "Analysis", ku: "شیکاری" },
  { src: "/work/cashier/kurdish/WebP/05-analysis-dark.webp", alt: "Analysis in dark mode", ku: "شیکاری بە دۆخی تاریک" },
  { src: "/work/cashier/kurdish/WebP/01-sign-in.webp", alt: "Sign in", ku: "چوونەژوورەوە" },
];
const rotations = [0];
const restingTransform = "translate3d(0, 0, 0) rotate(0deg) scale(1)";

function galleryTransform(source: HTMLElement, viewer: HTMLElement, phone: HTMLElement, index: number) {
  const start = source.getBoundingClientRect();
  const end = viewer.getBoundingClientRect();
  const x = start.left + start.width / 2 - end.left - end.width / 2;
  const y = start.top + start.height / 2 - end.top - end.height / 2;
  return `translate3d(${x}px, ${y}px, 0) rotate(${rotations[index]}deg) scale(${source.offsetWidth / phone.offsetWidth})`;
}

export function CashierGallery() {
  const { lang } = useLanguage();
  const label = (screen: typeof screens[number]) => lang === "ku" ? screen.ku : screen.alt;
  const [selected, setSelected] = useState<number | null>(null);
  const [closing, setClosing] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const expanded = useRef<HTMLDivElement>(null);
  const motion = useRef<Animation | null>(null);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const [direction, setDirection] = useState(0);
  const isOpen = selected !== null;

  useLayoutEffect(() => {
    if (!isOpen) return;
    const viewer = dialog.current;
    const phone = expanded.current;
    const source = trigger.current;
    if (!viewer || !phone || !source) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    viewer.showModal();

    function sizePreview() {
      if (!source || !viewer || !phone) return;
      const width = source.offsetWidth;
      const height = source.offsetHeight;
      if (!width || !height) return;
      // Lay out the same frame at gallery size, then scale the entire phone.
      const scale = Math.min(viewer.clientWidth * 0.94 / width, viewer.clientHeight * 0.76 / height);
      phone.style.width = `${width * scale}px`;
      phone.style.height = `${height * scale}px`;
      phone.style.setProperty("--gallery-phone-width", `${width}px`);
      phone.style.setProperty("--gallery-phone-scale", String(scale));
    }

    sizePreview();
    const resize = new ResizeObserver(sizePreview);
    resize.observe(viewer);
    resize.observe(source);

    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      motion.current = phone.animate(
        [{ transform: galleryTransform(source, viewer, phone, 0) }, { transform: restingTransform }],
        { duration: 650, easing: "cubic-bezier(.42,0,.18,1)" },
      );
    }
    return () => {
      resize.disconnect();
      motion.current?.cancel();
      viewer.close();
      document.body.style.overflow = previous;
    };
  }, [isOpen]);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  function close() {
    if (closing || selected === null) return;
    playSound("close");
    setClosing(true);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const phone = expanded.current;
    const viewer = dialog.current;
    const destination = trigger.current;
    if (!reduced && phone && viewer && destination) {
      const from = getComputedStyle(phone).transform;
      motion.current?.cancel();
      motion.current = phone.animate(
        [{ transform: from }, { transform: galleryTransform(destination, viewer, phone, 0) }],
        { duration: 450, easing: "cubic-bezier(.42,0,.28,1)", fill: "forwards" },
      );
    }
    timer.current = setTimeout(() => {
      dialog.current?.close();
      setSelected(null);
      setClosing(false);
      trigger.current?.focus({ preventScroll: true });
    }, reduced ? 0 : 450);
  }

  function navigate(step: number) {
    if (closing) return;
    playSound("swipe");
    setDirection(step);
    setSelected((current) => current === null ? null : (current + step + screens.length) % screens.length);
  }

  return <>
    <div data-preview-open={isOpen || undefined}>
      <button ref={trigger} type="button" data-sound="open" aria-haspopup="dialog"
        aria-label={lang === "ku" ? "گەورەکردنی وێنەکانی کاشێر" : "Enlarge cashier screenshots"}
        onClick={() => { setDirection(0); setSelected(0); }}
        data-lifted={isOpen || undefined}
        className="cashier-screen-trigger az-float relative z-20 block w-full cursor-zoom-in rounded-xl focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-[#e7bd62]">
        <LaptopFrame src={screens[0].src} alt={label(screens[0])} screenAspect="16 / 10" className="!w-full" priority />
      </button>
    </div>
    {selected !== null && createPortal(<dialog
      ref={dialog}
      aria-label={label(screens[selected])}
      className={`cashier-screen-dialog ${closing ? "is-closing" : ""}`}
      onCancel={(event) => { event.preventDefault(); close(); }}
      onKeyDown={(event) => { if (event.key === "ArrowRight" || event.key === "ArrowLeft") { event.preventDefault(); navigate(event.key === "ArrowRight" ? 1 : -1); } }}
      onClick={(event) => { if (event.target === event.currentTarget) close(); }}
    >
      <button type="button" data-sound="none" autoFocus aria-label={lang === "ku" ? "داخستن" : "Close cashier gallery"} onClick={close} className="absolute right-5 top-5 z-20 grid h-11 w-11 cursor-pointer place-items-center rounded-full border border-white/25 bg-black/60 text-white hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-[#e7bd62]">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
      </button>
      <div ref={expanded} className="cashier-screen-expanded" style={{ touchAction: "pan-y" }}
        onPointerDown={(event) => { pointer.current = { x: event.clientX, y: event.clientY }; event.currentTarget.setPointerCapture(event.pointerId); }}
        onPointerUp={(event) => { const start = pointer.current; pointer.current = null; if (start && Math.abs(event.clientX - start.x) > 45 && Math.abs(event.clientX - start.x) > Math.abs(event.clientY - start.y)) navigate(event.clientX < start.x ? 1 : -1); }}
        onPointerCancel={() => { pointer.current = null; }}>
        <div key={selected} className={`absolute inset-0 ${direction ? "cashier-screen-slide" : ""}`} style={{ "--slide-from": `${direction * 55}px` } as React.CSSProperties}>
          <div className="cashier-screen-magnified">
            <LaptopFrame src={screens[selected].src} alt={label(screens[selected])} screenAspect="16 / 10" className="!w-full pointer-events-none" priority />
          </div>
        </div>
      </div>
      <div className="absolute bottom-4 inset-x-0 flex items-center justify-center gap-5 text-white">
        <button type="button" data-sound="none" aria-label={lang === "ku" ? "وێنەی پێشوو" : "Previous screenshot"} onClick={() => navigate(-1)} className="h-11 w-11 rounded-full border border-white/25 bg-black/60 text-2xl cursor-pointer">‹</button>
        <span aria-live="polite" className="text-center text-sm"><span className="block">{label(screens[selected])}</span><span className="tabular-nums text-white/60">{selected + 1} / {screens.length}</span></span>
        <button type="button" data-sound="none" aria-label={lang === "ku" ? "وێنەی دواتر" : "Next screenshot"} onClick={() => navigate(1)} className="h-11 w-11 rounded-full border border-white/25 bg-black/60 text-2xl cursor-pointer">›</button>
      </div>
    </dialog>, document.body)}
    <style jsx global>{`
      [data-preview-open] .cashier-screen-trigger { animation-play-state:paused; }
      .cashier-screen-trigger[data-lifted] { opacity:0; }
      .cashier-screen-dialog { position:fixed; inset:0; margin:0; padding:0; width:100vw; max-width:none; height:100dvh; max-height:none; border:0; background:transparent; overflow:hidden; }
      .cashier-screen-dialog[open] { display:grid; place-items:center; }
      .cashier-screen-dialog::backdrop { animation:cashier-backdrop-in 650ms cubic-bezier(.42,0,.18,1) both; }
      .cashier-screen-expanded { position:relative; user-select:none; cursor:grab; }
      .cashier-screen-expanded:active { cursor:grabbing; }
      .cashier-screen-magnified {
        position:absolute; top:50%; left:50%; width:var(--gallery-phone-width);
        transform:translate(-50%,-50%) scale(var(--gallery-phone-scale));
      }
      .cashier-screen-slide { animation:cashier-slide 400ms cubic-bezier(.22,1,.36,1) both; }
      .cashier-screen-dialog.is-closing::backdrop { animation:cashier-backdrop-out 450ms ease both; }
      @keyframes cashier-slide { from { opacity:.35; transform:translateX(var(--slide-from)) scale(.97); } to { opacity:1; transform:translateX(0) scale(1); } }
      @keyframes cashier-backdrop-in { to { background:rgba(5,5,5,.82); backdrop-filter:blur(10px); } }
      @keyframes cashier-backdrop-out { from { background:rgba(5,5,5,.82); backdrop-filter:blur(10px); } to { background:transparent; backdrop-filter:blur(0); } }
      @media(prefers-reduced-motion:reduce) {
        .cashier-screen-slide,.cashier-screen-dialog::backdrop { animation:none!important; }
        .cashier-screen-dialog::backdrop { background:rgba(5,5,5,.82); }
      }
    `}</style>
  </>;
}
