import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useRef } from "react";
import OjolSprite from "@/assets/illustration/ojol-illustration-sprite.png";

gsap.registerPlugin(useGSAP);

const JUMLAH_FRAME = 6;
const LEBAR_FRAME = 676;
const TINGGI_FRAME = 528;
const FPS = 12; // kecepatan putar roda & debu

export default function OjolRunner() {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia(ref);
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const container = ref.current;
        const ojol = container?.querySelector<HTMLElement>("[data-ojol]");
        if (!container || !ojol) return;

        // 1) Jalan: dari luar kiri sampai luar kanan (pakai transform agar mulus)
        gsap.fromTo(ojol, { x: () => -ojol.offsetWidth, autoAlpha: 1 }, { x: () => container.offsetWidth, autoAlpha: 1, duration: 7, ease: "none", repeat: -1, repeatDelay: 5, repeatRefresh: true });

        // 2) Ganti frame: tiap frame tampil sama lama
        const sprite = { frame: 0 };
        gsap.to(sprite, {
          frame: JUMLAH_FRAME,
          duration: JUMLAH_FRAME / FPS,
          ease: "none",
          repeat: -1,
          onUpdate: () => {
            const i = Math.floor(sprite.frame) % JUMLAH_FRAME;
            ojol.style.backgroundPosition = `${(i * 100) / (JUMLAH_FRAME - 1)}% 0`;
          },
        });
      });
    },
    { scope: ref },
  );

  return (
    <div ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-6 z-20 h-24 overflow-hidden motion-reduce:hidden sm:h-32 lg:h-44">
      <div
        data-ojol
        className="invisible absolute bottom-0 left-0 h-full bg-no-repeat will-change-transform [image-rendering:pixelated]"
        style={{
          aspectRatio: `${LEBAR_FRAME} / ${TINGGI_FRAME}`,
          backgroundImage: `url(${OjolSprite})`,
          backgroundSize: `${JUMLAH_FRAME * 100}% 100%`,
        }}
      />
    </div>
  );
}
