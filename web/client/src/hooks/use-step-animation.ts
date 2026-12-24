import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useRef } from 'react';

gsap.registerPlugin(useGSAP);

/** Timeline diputar ulang setiap panel tampil, dijeda saat tersembunyi. */
export function useStepAnimation(build: (tl: gsap.core.Timeline) => void) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia(ref);
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline({
          paused: true,
          repeat: -1,
          repeatDelay: 2,
          defaults: { ease: 'power3.out', duration: 0.45 },
        });
        build(tl);
        const observer = new IntersectionObserver(([entry]) => {
          if (entry.isIntersecting) tl.restart();
          else tl.pause();
        });
        observer.observe(ref.current!);
        return () => observer.disconnect();
      });
    },
    { scope: ref },
  );
  return ref;
}
