"use client";

import { useLanguage } from "@/components/language-provider";
import { LatinText } from "@/components/latin-text";
import { BrandMark } from "@/components/brand-mark";
import { HeroFounders } from "@/components/hero-founders";

export function Hero() {
  const { t } = useLanguage();

  return (
    <section
      id="home"
      className="az-hero-wash relative z-0 flex min-h-[100svh] items-end overflow-hidden text-white lg:items-center"
    >
      <div
        className="az-grid pointer-events-none absolute inset-0 z-0 opacity-40"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-t from-ink via-transparent to-transparent opacity-80"
        aria-hidden
      />

      <div className="relative z-[1] mx-auto grid w-full max-w-6xl items-center gap-6 px-5 pb-12 pt-24 sm:gap-8 sm:px-8 sm:pb-24 sm:pt-28 lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:pb-16 lg:pt-24">
        <div className="order-2 lg:order-1">
          <div className="az-hero-enter" aria-label={t.brand}>
            <BrandMark width={256} className="w-36 sm:w-44 md:w-48 lg:w-56" />
          </div>
          <h1 className="az-hero-enter az-hero-enter-delay-1 mt-6 max-w-3xl font-display text-2xl font-medium leading-tight tracking-tight text-white sm:text-3xl md:text-4xl">
            {t.heroHeadline}
          </h1>
          <p className="az-hero-enter az-hero-enter-delay-2 mt-5 max-w-xl text-base leading-relaxed text-white/70 sm:text-lg">
            <LatinText text={t.heroBody} />
          </p>
          <div className="az-hero-enter az-hero-enter-delay-3 mt-8 flex sm:mt-10 flex-wrap items-center gap-4">
            <a
              href="#work"
              className="az-cta inline-flex h-11 items-center justify-center rounded-md bg-teal px-6 text-sm font-semibold text-ink hover:bg-teal-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
            >
              {t.heroCtaWork}
            </a>
            <a
              href="#contact"
              className="az-cta inline-flex h-11 items-center justify-center rounded-md border border-white/25 px-6 text-sm font-medium text-white/90 hover:border-teal hover:text-teal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
            >
              {t.heroCtaContact}
            </a>
          </div>
        </div>

        <HeroFounders />
      </div>
    </section>
  );
}
