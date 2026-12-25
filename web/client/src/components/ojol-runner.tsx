import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useRef } from "react";
import OjolIllustration from "@/assets/illustration/ojol-illustration.png";

gsap.registerPlugin(useGSAP);

export default function OjolRunner() {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia(ref);
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // mulai tepat di luar kiri layar, selesai tepat di luar kanan
        gsap.fromTo("[data-ojol]", { left: "0%", xPercent: -100, autoAlpha: 1 }, { left: "100%", xPercent: 0, autoAlpha: 1, duration: 7, ease: "none", repeat: -1, repeatDelay: 5 });
      });
    },
    { scope: ref },
  );

  return (
    <div ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-6 z-20 h-24 overflow-hidden motion-reduce:hidden sm:h-32 lg:h-44">
      <img data-ojol src={OjolIllustration} alt="" className="absolute bottom-0 left-0 block invisible h-full w-auto max-w-none [image-rendering:pixelated]" />
    </div>
  );
}
