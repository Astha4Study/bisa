import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useRef } from "react";
import OjolSprite from "@/assets/illustration/ojol-illustration-sprite.png";
import OjolMalam from "@/assets/illustration/ojol-illustration-malam.png";

gsap.registerPlugin(useGSAP);

const JUMLAH_FRAME = 6;
const LEBAR_FRAME = 676;
const TINGGI_FRAME = 528;
const FPS = 12; // kecepatan putar roda & debu

const LEBAR_MALAM = 960; // lebih lebar karena ada sorot lampu

// Area terang di badan ojol: lebar lalu tinggi. Perbesar kalau mau cahaya lebih luas.
const CAHAYA = "radial-gradient(ellipse 45% 95% at var(--lampu-x, -999px) 25%, #000 20%, rgb(0 0 0 / .6) 55%, transparent 100%)";

export default function OjolRunner() {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia(ref);

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const container = ref.current;
        const ojol = container?.querySelector<HTMLElement>("[data-ojol]");
        if (!container || !ojol) return;

        const frames = ojol.querySelectorAll<HTMLElement>("[data-frame]");

        // Lampu jalan ada di HeroIllustration, tepat di tengah .lamp-sprite
        const lampu = container.closest("section")?.querySelector<HTMLElement>(".lamp-sprite");
        const sorot = () => {
          if (!lampu) return;
          const l = lampu.getBoundingClientRect();
          const o = ojol.getBoundingClientRect();
          ojol.style.setProperty("--lampu-x", `${l.left + l.width / 2 - o.left}px`);
        };

        // 1) Jalan: dari luar kiri sampai luar kanan
        gsap.fromTo(ojol, { x: () => -ojol.offsetWidth * (LEBAR_MALAM / LEBAR_FRAME), autoAlpha: 1 }, { x: () => container.offsetWidth, autoAlpha: 1, duration: 7, ease: "none", repeat: -1, repeatDelay: 5, repeatRefresh: true, onUpdate: sorot });

        // 2) Ganti frame: sprite siang dan malam selalu di frame yang sama
        const sprite = { frame: 0 };
        gsap.to(sprite, {
          frame: JUMLAH_FRAME,
          duration: JUMLAH_FRAME / FPS,
          ease: "none",
          repeat: -1,
          onUpdate: () => {
            const i = Math.floor(sprite.frame) % JUMLAH_FRAME;
            frames.forEach((el) => {
              el.style.backgroundPosition = `${(i * 100) / (JUMLAH_FRAME - 1)}% 0`;
            });
          },
        });
      });
    },
    { scope: ref },
  );

  return (
    <div ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-6 z-20 h-24 overflow-hidden motion-reduce:hidden sm:h-32 lg:h-44">
      <div data-ojol className="invisible absolute bottom-0 left-0 h-full will-change-transform" style={{ aspectRatio: `${LEBAR_FRAME} / ${TINGGI_FRAME}` }}>
        {/* siang */}
        <div data-frame className="absolute inset-0 bg-no-repeat transition-opacity duration-700 [image-rendering:pixelated] dark:opacity-0" style={{ backgroundImage: `url(${OjolSprite})`, backgroundSize: `${JUMLAH_FRAME * 100}% 100%` }} />
        {/* malam */}
        <div
          data-frame
          className="absolute inset-y-0 left-0 bg-no-repeat opacity-0 transition-opacity duration-700 [image-rendering:pixelated] dark:opacity-100"
          style={{
            width: `${(LEBAR_MALAM / LEBAR_FRAME) * 100}%`,
            backgroundImage: `url(${OjolMalam})`,
            backgroundSize: `${JUMLAH_FRAME * 100}% 100%`,
          }}
        />
        {/* terkena lampu jalan: hanya di tema gelap */}
        <div
          data-frame
          className="absolute inset-0 hidden bg-no-repeat [image-rendering:pixelated] dark:block"
          style={{
            backgroundImage: `url(${OjolSprite})`,
            backgroundSize: `${JUMLAH_FRAME * 100}% 100%`,
            filter: "brightness(1.05) sepia(0.35) saturate(1.3)",
            maskImage: CAHAYA,
            WebkitMaskImage: CAHAYA,
          }}
        />
      </div>
    </div>
  );
}
