import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useRef } from 'react';

gsap.registerPlugin(useGSAP, ScrollTrigger);

const MOTION = '(prefers-reduced-motion: no-preference)';

/** Timeline berulang yang hanya berjalan saat elemennya terlihat. */
export function useLoop(build: (tl: gsap.core.Timeline) => void) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia(ref);
      mm.add(MOTION, () => {
        build(
          gsap.timeline({
            repeat: -1,
            repeatRefresh: true,
            repeatDelay: 0.8,
            scrollTrigger: {
              trigger: ref.current,
              start: 'top 85%',
              end: 'bottom 10%',
              toggleActions: 'play pause resume pause',
            },
          }),
        );
      });
    },
    { scope: ref },
  );
  return ref;
}

/** Animasi masuk bertahap untuk kartu fitur. */
export function useCardReveal() {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia(ref);
      mm.add(MOTION, () => {
        gsap.from('article', {
          y: 32,
          autoAlpha: 0,
          duration: 0.7,
          ease: 'power3.out',
          stagger: 0.12,
          clearProps: 'transform,opacity,visibility',
          scrollTrigger: { trigger: ref.current, start: 'top 80%', once: true },
        });
      });
    },
    { scope: ref },
  );
  return ref;
}
