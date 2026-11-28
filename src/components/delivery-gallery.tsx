"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { PhoneFrame } from "@/components/device-frames";

const screens = [
  { src: "/work/delivery/delivery-home-new.jpg", alt: "Delivery app home dashboard", position: "az-float-slow absolute left-[4%] top-[12%] z-10 -rotate-[14deg] sm:left-[8%] sm:top-[8%]" },
  { src: "/work/delivery/delivery-deliveries-light.jpg", alt: "Delivery app deliveries in light mode", position: "az-float relative z-30" },
  { src: "/work/delivery/delivery-deliveries-dark.jpg", alt: "Delivery app deliveries in dark mode", position: "az-float-slow absolute right-[2%] top-[18%] z-20 rotate-[12deg] sm:right-[6%] sm:top-[14%]" },
];

export function DeliveryGallery() {
  const [selected, setSelected] = useState<number | null>(null);
  const [closing, setClosing] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const expanded = useRef<HTMLDivElement>(null);
  const origin = useRef({ x: 0, y: 0, scale: 1, rotation: 0 });
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const [direction, setDirection] = useState(1);
  const isOpen = selected !== null;

  useLayoutEffect(() => {
    if (!isOpen) return;
    dialog.current?.showModal();
    const source = trigger.current?.getBoundingClientRect();
    const target = expanded.current?.getBoundingClientRect();
    if (source && target) {
      origin.current = { x: source.x + source.width / 2 - target.x - target.width / 2, y: source.y + source.height / 2 - target.y - target.height / 2, scale: (trigger.current?.offsetWidth ?? source.width) / target.width, rotation: Number(trigger.current?.dataset.rotation ?? 0) };
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        const { x, y, scale, rotation } = origin.current;
        expanded.current?.animate([{ transform: `translate(${x}px,${y}px) rotate(${rotation}deg) scale(${scale})` }, { transform: "translate(0,0) rotate(0) scale(1)" }], { duration: 700, easing: "cubic-bezier(.22,1,.36,1)", fill: "both" });
      }
    }
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [isOpen]);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  function close() {
    if (closing) return;
    setClosing(true);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const { x, y, scale, rotation } = origin.current;
    if (!reduced) expanded.current?.animate([{ transform: "translate(0,0) rotate(0) scale(1)", opacity: 1 }, { transform: `translate(${x}px,${y}px) rotate(${rotation}deg) scale(${scale})`, opacity: 0 }], { duration: 450, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" });
    timer.current = setTimeout(() => {
      dialog.current?.close();
      setSelected(null);
      setClosing(false);
      trigger.current?.focus({ preventScroll: true });
    }, reduced ? 0 : 450);
  }

  function navigate(step: number) {
    if (closing) return;
    setDirection(step);
    setSelected((current) => current === null ? null : (current + step + screens.length) % screens.length);
  }

  return <>
    <div className="az-stage relative mx-auto flex min-h-[22rem] items-end justify-center pb-4 sm:min-h-[26rem] md:min-h-[28rem]">
      <div className="pointer-events-none absolute inset-x-8 bottom-0 h-24 rounded-[100%] bg-teal/15 blur-2xl" aria-hidden />
      {screens.map((screen, index) => <button
        key={screen.src}
        type="button"
        aria-label={`Enlarge ${screen.alt}`}
        aria-haspopup="dialog"
        data-rotation={index === 0 ? -14 : index === 2 ? 12 : 0}
        onClick={(event) => { trigger.current = event.currentTarget; setSelected(index); }}
        className={`delivery-phone-trigger w-[min(42vw,11.5rem)] shrink-0 cursor-zoom-in rounded-[2rem] focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-[#e7bd62] sm:w-[13.5rem] md:w-[15rem] ${screen.position}`}
      >
        <PhoneFrame src={screen.src} alt={screen.alt} className="!w-full" priority={index === 1} />
      </button>)}
    </div>
    {selected !== null && createPortal(<dialog
      ref={dialog}
      aria-label={screens[selected].alt}
      className={`delivery-phone-dialog ${closing ? "is-closing" : ""}`}
      onCancel={(event) => { event.preventDefault(); close(); }}
      onKeyDown={(event) => { if (event.key === "ArrowRight" || event.key === "ArrowLeft") { event.preventDefault(); navigate(event.key === "ArrowRight" ? 1 : -1); } }}
      onClick={(event) => { if (event.target === event.currentTarget) close(); }}
    >
      <button type="button" autoFocus aria-label="Close enlarged phone" onClick={close} className="absolute right-5 top-5 z-20 grid h-11 w-11 cursor-pointer place-items-center rounded-full border border-white/25 bg-black/60 text-white hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-[#e7bd62]">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
      </button>
      <div ref={expanded} className="delivery-phone-expanded" style={{ touchAction: "pan-y" }}
        onPointerDown={(event) => { pointer.current = { x: event.clientX, y: event.clientY }; event.currentTarget.setPointerCapture(event.pointerId); }}
        onPointerUp={(event) => { const start = pointer.current; pointer.current = null; if (start && Math.abs(event.clientX - start.x) > 45 && Math.abs(event.clientX - start.x) > Math.abs(event.clientY - start.y)) navigate(event.clientX < start.x ? 1 : -1); }}
        onPointerCancel={() => { pointer.current = null; }}>
        <div key={selected} className="delivery-phone-slide" style={{ "--slide-from": `${direction * 55}px` } as React.CSSProperties}>
          <PhoneFrame src={screens[selected].src} alt={screens[selected].alt} className="!w-[min(78vw,calc(78dvh*9/19.5))] pointer-events-none" priority />
        </div>
      </div>
      <div className="absolute bottom-4 inset-x-0 flex items-center justify-center gap-5 text-white">
        <button type="button" aria-label="Previous phone" onClick={() => navigate(-1)} className="h-11 w-11 rounded-full border border-white/25 bg-black/60 text-2xl cursor-pointer">‹</button>
        <span aria-live="polite" className="text-sm tabular-nums">{selected + 1} / {screens.length}</span>
        <button type="button" aria-label="Next phone" onClick={() => navigate(1)} className="h-11 w-11 rounded-full border border-white/25 bg-black/60 text-2xl cursor-pointer">›</button>
      </div>
    </dialog>, document.body)}
    <style jsx global>{`
      .delivery-phone-trigger:hover .az-phone { filter: brightness(1.08); }
      .delivery-phone-dialog { position:fixed; inset:0; margin:0; padding:0; width:100vw; max-width:none; height:100dvh; max-height:none; border:0; background:transparent; overflow:hidden; }
      .delivery-phone-dialog[open] { display:grid; place-items:center; }
      .delivery-phone-dialog::backdrop { background:rgba(5,5,5,.86); backdrop-filter:blur(12px); animation:delivery-backdrop-in 280ms ease both; }
      .delivery-phone-expanded { user-select:none; cursor:grab; filter:drop-shadow(0 20px 45px rgba(0,0,0,.5)); }
      .delivery-phone-expanded:active { cursor:grabbing; }
      .delivery-phone-slide { animation:delivery-slide 400ms cubic-bezier(.22,1,.36,1) both; }
      .delivery-phone-dialog.is-closing::backdrop { animation:delivery-backdrop-out 450ms ease both; }
      @keyframes delivery-slide { from { opacity:.35; transform:translateX(var(--slide-from)) scale(.97); } to { opacity:1; transform:translateX(0) scale(1); } }
      @keyframes delivery-phone-in { from { opacity:0; transform:translateY(35px) scale(.72) rotate(-3deg); } to { opacity:1; transform:translateY(0) scale(1) rotate(0); } }
      @keyframes delivery-phone-out { to { opacity:0; transform:translateY(20px) scale(.84); } }
      @keyframes delivery-backdrop-in { from { opacity:0; } to { opacity:1; } }
      @keyframes delivery-backdrop-out { to { opacity:0; } }
      @media(prefers-reduced-motion:reduce) { .delivery-phone-slide,.delivery-phone-dialog::backdrop { animation:none!important; } }
    `}</style>
  </>;
}
