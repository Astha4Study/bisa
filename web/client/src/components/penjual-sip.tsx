import { useEffect, useState } from "react";
import PenjualSpriteImage from "@/assets/illustration/penjual-sprite-illustration.png";
import { cn } from "@/lib/utils";

const FRAME_TERAKHIR = 4; // 5 frame: 0 sampai 4
const DURASI_FRAME_MS = 90;

export default function PenjualSip({ className }: { className?: string }) {
  const [disorot, setDisorot] = useState(false);
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    const target = disorot ? FRAME_TERAKHIR : 0;
    if (frame === target) return;

    const kurangiGerak = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => setFrame(kurangiGerak ? target : frame + Math.sign(target - frame)), kurangiGerak ? 0 : DURASI_FRAME_MS);
    return () => clearTimeout(timer);
  }, [disorot, frame]);

  return (
    <div
      role="img"
      aria-label="Penjual memberi jempol saat disorot"
      onPointerEnter={() => setDisorot(true)}
      onPointerLeave={() => setDisorot(false)}
      className={cn("aspect-384/608 bg-size-[500%_100%] bg-no-repeat [image-rendering:pixelated]", className)}
      style={{
        backgroundImage: `url(${PenjualSpriteImage})`,
        backgroundPosition: `${(frame / FRAME_TERAKHIR) * 100}% 0`,
      }}
    />
  );
}
