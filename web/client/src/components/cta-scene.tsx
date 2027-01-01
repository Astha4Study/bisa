import CtaSiang from "@/assets/illustration/illustration-CTA.png";
import CtaMalam from "@/assets/illustration/illustration-CTA-malam-sprite.png";

// 4 frame berjajar: bintang berkedip dan cahaya lampu bergetar halus
const styles = `
.cta-wrap { container-type: size; }

/* Meniru object-cover object-[70%_100%] supaya siang dan malam sejajar */
.cta-box {
  --w: max(100cqw, 100cqh * 2636 / 1472);
  position: absolute;
  bottom: 0;
  width: var(--w);
  left: calc((100cqw - var(--w)) * 0.7);
  aspect-ratio: 2636 / 1472;
}

.cta-malam {
  background-size: 400% 100%;
  animation: cta-kedip 1.6s steps(4) infinite;
}

@keyframes cta-kedip {
  from { background-position: 0% 0; }
  to { background-position: 133.3333% 0; }
}

@media (prefers-reduced-motion: reduce) {
  .cta-malam { animation: none; }
}
`;

export default function CtaScene() {
  return (
    <div aria-hidden="true" className="cta-wrap pointer-events-none absolute inset-0 -z-10">
      <style>{styles}</style>
      <div className="cta-box">
        <img src={CtaSiang} alt="" className="absolute inset-0 size-full transition-opacity duration-700 [image-rendering:pixelated] dark:opacity-0" />
        <div className="cta-malam absolute inset-0 opacity-0 transition-opacity duration-700 [image-rendering:pixelated] dark:opacity-100" style={{ backgroundImage: `url(${CtaMalam})` }} />
      </div>
    </div>
  );
}
