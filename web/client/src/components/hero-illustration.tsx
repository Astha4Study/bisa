import HeroImage from "@/assets/illustration/illustration-hero.png";
import HeroLampSprite from "@/assets/illustration/hero-lamp-sprite.png";

const styles = `
/* Nomor frame sprite: 0 = mati, 7 = menyala.
   Bertipe integer, jadi tidak pernah berhenti di antara dua frame. */
@property --lamp-frame {
  syntax: "<integer>";
  inherits: false;
  initial-value: 0;
}

.lamp-sprite {
  position: absolute;
  left: 33.384%;
  top: 47.826%;
  width: 20.865%;
  height: 50.068%;
  background-repeat: no-repeat;
  background-size: 800% 100%;
  background-position: calc(var(--lamp-frame) * 100% / 7) 0;
  image-rendering: pixelated;
  transition: --lamp-frame 700ms linear;
}

.hero-scene {
  transition: filter 700ms ease;
}

.dark .lamp-sprite {
  --lamp-frame: 7;
}

.dark .hero-scene {
  filter: brightness(0.75);
}

@media (prefers-reduced-motion: reduce) {
  .lamp-sprite,
  .hero-scene {
    transition: none;
  }
}
`;

export default function HeroIllustration() {
  return (
    <div className="pointer-events-none absolute bottom-6 right-0 z-0 aspect-2636/1472 w-[28.65rem] max-w-full sm:w-[35.8rem] lg:w-[62.7rem]">
      <style>{styles}</style>
      <img src={HeroImage} alt="Robot BISA di samping gerobak UMKM dan pohon rindang" width={2636} height={1472} className="hero-scene block h-full w-full [image-rendering:pixelated]" />
      <span aria-hidden="true" className="lamp-sprite" style={{ backgroundImage: `url(${HeroLampSprite})` }} />
    </div>
  );
}
