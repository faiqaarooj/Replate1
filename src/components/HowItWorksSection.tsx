import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { DiscoverIllustrationSvg, ReserveIllustrationSvg } from './Illustrations';

interface HowItWorksSectionProps {
  onExploreFood: () => void;
}

export const HowItWorksSection: React.FC<HowItWorksSectionProps> = ({ onExploreFood }) => {
  const sectionRef = useRef<HTMLElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setIsVisible(true);
      return;
    }

    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setIsVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.18, rootMargin: '0px 0px -40px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      id="how-it-works"
      ref={sectionRef}
      className="bg-grid-light overflow-x-clip py-16 md:py-24"
    >
      <div className="mx-auto max-w-6xl px-6">
        <div className="text-center">
          <p className="text-xs font-bold tracking-wider text-[#2E5CE0] uppercase">
            04 / HOW REPLATE WORKS
          </p>
          <h2
            className="mx-auto mt-3 font-display text-4xl leading-[0.98] font-extrabold tracking-tight text-[#2E5CE0] uppercase sm:text-5xl"
            style={{ textWrap: 'balance' }}
          >
            GOOD FOOD.
            <br />
            <span className="relative inline-block">
              DISCOVER &amp; RESERVE.
              <span
                aria-hidden="true"
                className="absolute -bottom-1.5 left-0 h-1.5 w-full rounded-full bg-[#D9FF54]"
              />
            </span>
          </h2>
        </div>

        {/* Two Cards Side-by-Side (Desktop & Tablet), Stacked (Mobile) */}
        <div className="mx-auto mt-14 grid max-w-4xl grid-cols-1 gap-8 sm:grid-cols-2 sm:gap-7 lg:gap-10">
          {/* Card 01 — DISCOVER */}
          <article
            style={{ transitionDelay: isVisible ? '0ms' : '0ms' }}
            className={`group flex flex-col justify-between rounded-[30px] bg-[#FF95BF] p-6 text-[#102B26] shadow-[0_10px_24px_rgba(16,43,38,0.08)] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] sm:p-7 lg:p-9 ${
              isVisible
                ? 'translate-y-0 opacity-100 sm:-rotate-3 hover:-translate-y-2 hover:shadow-[0_18px_36px_rgba(16,43,38,0.16)] sm:hover:-rotate-1'
                : 'translate-y-8 opacity-0 sm:rotate-0'
            }`}
          >
            <div>
              <span className="inline-flex h-8 min-w-10 items-center justify-center rounded-full bg-white px-3 font-mono text-xs font-bold text-[#102B26] shadow-2xs">
                01
              </span>
              <h3 className="mt-5 font-display text-2xl font-extrabold tracking-tight text-[#102B26] uppercase sm:text-[1.65rem] lg:text-3xl">
                DISCOVER
              </h3>
            </div>

            <div className="my-7 flex items-center justify-center sm:my-8">
              <DiscoverIllustrationSvg className="h-28 w-36 transition-transform duration-300 group-hover:scale-105 sm:h-32 sm:w-44 lg:h-36 lg:w-48" />
            </div>

            <p className="text-sm leading-relaxed font-semibold text-[#102B26]/90 sm:text-base">
              Find nearby surplus meals at 50–70% off.
            </p>
          </article>

          {/* Card 02 — RESERVE */}
          <article
            style={{ transitionDelay: isVisible ? '150ms' : '0ms' }}
            className={`group flex flex-col justify-between rounded-[30px] bg-[#C6ACFF] p-6 text-[#102B26] shadow-[0_10px_24px_rgba(16,43,38,0.08)] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] sm:p-7 lg:p-9 ${
              isVisible
                ? 'translate-y-0 opacity-100 sm:rotate-2 hover:-translate-y-2 hover:shadow-[0_18px_36px_rgba(16,43,38,0.16)] sm:hover:rotate-0'
                : 'translate-y-8 opacity-0 sm:rotate-0'
            }`}
          >
            <div>
              <span className="inline-flex h-8 min-w-10 items-center justify-center rounded-full bg-white px-3 font-mono text-xs font-bold text-[#102B26] shadow-2xs">
                02
              </span>
              <h3 className="mt-5 font-display text-2xl font-extrabold tracking-tight text-[#102B26] uppercase sm:text-[1.65rem] lg:text-3xl">
                RESERVE
              </h3>
            </div>

            <div className="my-7 flex items-center justify-center sm:my-8">
              <ReserveIllustrationSvg className="h-28 w-36 transition-transform duration-300 group-hover:scale-105 sm:h-32 sm:w-44 lg:h-36 lg:w-48" />
            </div>

            <p className="text-sm leading-relaxed font-semibold text-[#102B26]/90 sm:text-base">
              Choose your food and reserve it before it&apos;s gone.
            </p>
          </article>
        </div>

        <div className="mt-12 flex flex-col items-center gap-3 text-center">
          <button
            type="button"
            onClick={onExploreFood}
            className="inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-full bg-[#2E5CE0] px-7 text-sm font-bold text-white shadow-sm transition-transform duration-150 hover:scale-[1.03] hover:bg-[#1E47C5] focus-visible:outline-2 focus-visible:outline-[#102B26]"
          >
            Explore Food
            <ArrowUpRight className="h-4 w-4" />
          </button>
          <p className="text-xs text-[#102B26]/65">
            Good for your budget. Better for the planet.
          </p>
        </div>
      </div>
    </section>
  );
};
