"use client";

import { useEffect, useRef, useState } from "react";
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

  useEffect(() => {
    if (selected === null) return;
    dialog.current?.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [selected]);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  function close() {
    if (closing) return;
    setClosing(true);
    timer.current = setTimeout(() => {
      dialog.current?.close();
      setSelected(null);
      setClosing(false);
      trigger.current?.focus({ preventScroll: true });
    }, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 220);
  }

  return <>
    <div className="az-stage relative mx-auto flex min-h-[22rem] items-end justify-center pb-4 sm:min-h-[26rem] md:min-h-[28rem]">
      <div className="pointer-events-none absolute inset-x-8 bottom-0 h-24 rounded-[100%] bg-teal/15 blur-2xl" aria-hidden />
      {screens.map((screen, index) => <button
        key={screen.src}
        type="button"
        aria-label={`Enlarge ${screen.alt}`}
        aria-haspopup="dialog"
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
      onClick={(event) => { if (event.target === event.currentTarget) close(); }}
    >
      <button type="button" autoFocus aria-label="Close enlarged phone" onClick={close} className="absolute right-5 top-5 z-20 grid h-11 w-11 cursor-pointer place-items-center rounded-full border border-white/25 bg-black/60 text-white hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-[#e7bd62]">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
      </button>
      <div className="delivery-phone-expanded pointer-events-none">
        <PhoneFrame src={screens[selected].src} alt={screens[selected].alt} className="!w-[min(78vw,calc(78dvh*9/19.5))]" priority />
      </div>
    </dialog>, document.body)}
    <style jsx global>{`
      .delivery-phone-trigger:hover .az-phone { filter: brightness(1.08); }
      .delivery-phone-dialog { position:fixed; inset:0; margin:0; padding:0; width:100vw; max-width:none; height:100dvh; max-height:none; border:0; background:transparent; overflow:hidden; }
      .delivery-phone-dialog[open] { display:grid; place-items:center; }
      .delivery-phone-dialog::backdrop { background:rgba(5,5,5,.86); backdrop-filter:blur(12px); animation:delivery-backdrop-in 280ms ease both; }
      .delivery-phone-expanded { animation:delivery-phone-in 420ms cubic-bezier(.16,1,.3,1) both; filter:drop-shadow(0 20px 45px rgba(0,0,0,.5)); }
      .delivery-phone-dialog.is-closing .delivery-phone-expanded { animation:delivery-phone-out 220ms ease both; }
      .delivery-phone-dialog.is-closing::backdrop { animation:delivery-backdrop-out 220ms ease both; }
      @keyframes delivery-phone-in { from { opacity:0; transform:translateY(35px) scale(.72) rotate(-3deg); } to { opacity:1; transform:translateY(0) scale(1) rotate(0); } }
      @keyframes delivery-phone-out { to { opacity:0; transform:translateY(20px) scale(.84); } }
      @keyframes delivery-backdrop-in { from { opacity:0; } to { opacity:1; } }
      @keyframes delivery-backdrop-out { to { opacity:0; } }
      @media(prefers-reduced-motion:reduce) { .delivery-phone-expanded,.delivery-phone-dialog::backdrop { animation:none!important; } }
    `}</style>
  </>;
}
