"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { playSound } from "@/lib/sound";
import { PhoneFrame } from "@/components/device-frames";

const screens = [
  { src: "/work/delivery/delivery-home-new.jpg", alt: "Delivery app home dashboard", position: "az-float-slow absolute left-[4%] top-[12%] z-10 -rotate-[14deg] sm:left-[8%] sm:top-[8%]" },
  { src: "/work/delivery/delivery-deliveries-light.jpg", alt: "Delivery app deliveries in light mode", position: "az-float relative z-30" },
  { src: "/work/delivery/delivery-deliveries-dark.jpg", alt: "Delivery app deliveries in dark mode", position: "az-float-slow absolute right-[2%] top-[18%] z-20 rotate-[12deg] sm:right-[6%] sm:top-[14%]" },
];

const rotations = [-14, 0, 12];
const restingTransform = "translate3d(0, 0, 0) rotate(0deg) scale(1)";

function galleryTransform(source: HTMLElement, viewer: HTMLElement, phone: HTMLElement, index: number) {
  const start = source.getBoundingClientRect();
  const end = viewer.getBoundingClientRect();
  const x = start.left + start.width / 2 - end.left - end.width / 2;
  const y = start.top + start.height / 2 - end.top - end.height / 2;
  return `translate3d(${x}px, ${y}px, 0) rotate(${rotations[index]}deg) scale(${source.offsetWidth / phone.offsetWidth})`;
}

export function DeliveryGallery() {
  const [selected, setSelected] = useState<number | null>(null);
  const [closing, setClosing] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const expanded = useRef<HTMLDivElement>(null);
  const phones = useRef<(HTMLButtonElement | null)[]>([]);
  const openingIndex = useRef(0);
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
      const scale = Math.min(viewer.clientWidth * 0.82 / width, viewer.clientHeight * 0.78 / height);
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
        [{ transform: galleryTransform(source, viewer, phone, openingIndex.current) }, { transform: restingTransform }],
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
    const destination = phones.current[selected];
    if (!reduced && phone && viewer && destination) {
      const from = getComputedStyle(phone).transform;
      motion.current?.cancel();
      motion.current = phone.animate(
        [{ transform: from }, { transform: galleryTransform(destination, viewer, phone, selected) }],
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
    <div data-preview-open={isOpen || undefined} className="az-stage relative mx-auto flex min-h-[22rem] items-end justify-center pb-4 sm:min-h-[26rem] md:min-h-[28rem]">
      <div className="pointer-events-none absolute inset-x-8 bottom-0 h-24 rounded-[100%] bg-teal/15 blur-2xl" aria-hidden />
      {screens.map((screen, index) => <button
        key={screen.src}
        type="button"
        data-sound="open"
        aria-label={`Enlarge ${screen.alt}`}
        aria-haspopup="dialog"
        ref={(element) => { phones.current[index] = element; }}
        data-lifted={index === selected || undefined}
        onClick={(event) => {
          trigger.current = event.currentTarget;
          openingIndex.current = index;
          setDirection(0);
          setSelected(index);
        }}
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
      <button type="button" data-sound="none" autoFocus aria-label="Close enlarged phone" onClick={close} className="absolute right-5 top-5 z-20 grid h-11 w-11 cursor-pointer place-items-center rounded-full border border-white/25 bg-black/60 text-white hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-[#e7bd62]">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
      </button>
      <div ref={expanded} className="delivery-phone-expanded" style={{ touchAction: "pan-y" }}
        onPointerDown={(event) => { pointer.current = { x: event.clientX, y: event.clientY }; event.currentTarget.setPointerCapture(event.pointerId); }}
        onPointerUp={(event) => { const start = pointer.current; pointer.current = null; if (start && Math.abs(event.clientX - start.x) > 45 && Math.abs(event.clientX - start.x) > Math.abs(event.clientY - start.y)) navigate(event.clientX < start.x ? 1 : -1); }}
        onPointerCancel={() => { pointer.current = null; }}>
        <div key={selected} className={`absolute inset-0 ${direction ? "delivery-phone-slide" : ""}`} style={{ "--slide-from": `${direction * 55}px` } as React.CSSProperties}>
          <div className="delivery-phone-magnified">
            <PhoneFrame src={screens[selected].src} alt={screens[selected].alt} className="!w-full pointer-events-none" priority />
          </div>
        </div>
      </div>
      <div className="absolute bottom-4 inset-x-0 flex items-center justify-center gap-5 text-white">
        <button type="button" data-sound="none" aria-label="Previous phone" onClick={() => navigate(-1)} className="h-11 w-11 rounded-full border border-white/25 bg-black/60 text-2xl cursor-pointer">‹</button>
        <span aria-live="polite" className="text-sm tabular-nums">{selected + 1} / {screens.length}</span>
        <button type="button" data-sound="none" aria-label="Next phone" onClick={() => navigate(1)} className="h-11 w-11 rounded-full border border-white/25 bg-black/60 text-2xl cursor-pointer">›</button>
      </div>
    </dialog>, document.body)}
    <style jsx global>{`
      [data-preview-open] .delivery-phone-trigger { animation-play-state:paused; }
      .delivery-phone-trigger[data-lifted] { opacity:0; }
      .delivery-phone-dialog { position:fixed; inset:0; margin:0; padding:0; width:100vw; max-width:none; height:100dvh; max-height:none; border:0; background:transparent; overflow:hidden; }
      .delivery-phone-dialog[open] { display:grid; place-items:center; }
      .delivery-phone-dialog::backdrop { animation:delivery-backdrop-in 650ms cubic-bezier(.42,0,.18,1) both; }
      .delivery-phone-expanded { position:relative; user-select:none; cursor:grab; }
      .delivery-phone-expanded:active { cursor:grabbing; }
      .delivery-phone-magnified {
        position:absolute; top:50%; left:50%; width:var(--gallery-phone-width);
        transform:translate(-50%,-50%) scale(var(--gallery-phone-scale));
      }
      .delivery-phone-slide { animation:delivery-slide 400ms cubic-bezier(.22,1,.36,1) both; }
      .delivery-phone-dialog.is-closing::backdrop { animation:delivery-backdrop-out 450ms ease both; }
      @keyframes delivery-slide { from { opacity:.35; transform:translateX(var(--slide-from)) scale(.97); } to { opacity:1; transform:translateX(0) scale(1); } }
      @keyframes delivery-backdrop-in { to { background:rgba(5,5,5,.82); backdrop-filter:blur(10px); } }
      @keyframes delivery-backdrop-out { from { background:rgba(5,5,5,.82); backdrop-filter:blur(10px); } to { background:transparent; backdrop-filter:blur(0); } }
      @media(prefers-reduced-motion:reduce) {
        .delivery-phone-slide,.delivery-phone-dialog::backdrop { animation:none!important; }
        .delivery-phone-dialog::backdrop { background:rgba(5,5,5,.82); }
      }
    `}</style>
  </>;
}
