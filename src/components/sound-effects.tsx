"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import {
  handleVisibility,
  playSound,
  setSoundEnabled,
  startMusic,
  soundEnabled,
  subscribeSound,
  type SoundName,
} from "@/lib/sound";
import { cn } from "@/lib/utils";

const SOUNDS = new Set<string>(["tap", "open", "close", "swipe", "success", "error"]);

/**
 * Starts the soundtrack on the visitor's first click, tap or key press
 * (browsers block audio before that), and pauses it while the tab is hidden.
 *
 * Plays a soft tap for any link or button click. Elements can pick a
 * different sound with data-sound="open" etc., or opt out with data-sound="none"
 * (used where a component plays its own sound, e.g. gallery close/next).
 */
export function SoundEffects() {
  useEffect(() => {
    function onClick(event: MouseEvent) {
      const target = event.target as Element | null;
      if (!target?.closest) return;
      const tagged = target.closest<HTMLElement>("[data-sound]");
      if (tagged) {
        const name = tagged.dataset.sound ?? "";
        if (SOUNDS.has(name)) playSound(name as SoundName);
        return;
      }
      const control = target.closest<HTMLElement>("a[href], button, [role='button']");
      if (!control || control.matches(":disabled, [aria-disabled='true']")) return;
      playSound("tap");
    }
    const gestures = ["pointerdown", "keydown", "touchend"] as const;
    // Not removed after the first event: some gestures (a touch scroll) do not
    // unlock audio, so keep trying. startMusic() is a no-op once it is playing.
    function onGesture() {
      startMusic();
    }
    gestures.forEach((type) => window.addEventListener(type, onGesture, { capture: true, passive: true }));
    document.addEventListener("click", onClick);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      gestures.forEach((type) => window.removeEventListener(type, onGesture, true));
      document.removeEventListener("click", onClick);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  return null;
}

export function SoundToggle({ className }: { className?: string }) {
  const { t } = useLanguage();
  const on = useSyncExternalStore(subscribeSound, soundEnabled, () => true);
  const label = on ? t.soundOff : t.soundOn;

  return (
    <button
      type="button"
      data-sound="none"
      aria-pressed={on}
      aria-label={label}
      title={label}
      onClick={() => {
        setSoundEnabled(!on);
        if (!on) playSound("tap");
      }}
      className={cn(
        "relative z-10 inline-flex h-9 w-9 touch-manipulation items-center justify-center rounded-md border border-white/15 bg-white/5 text-white/70 transition-colors hover:border-teal/60 hover:text-teal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal",
        className,
      )}
    >
      {on ? (
        <Volume2 aria-hidden="true" className="size-4" />
      ) : (
        <VolumeX aria-hidden="true" className="size-4" />
      )}
    </button>
  );
}
