import { useRef } from "react";

interface PixelCoverProps {
  src: string;
  /** Tailwind object-fit classes for the image. */
  fit: string;
}

const W = 80;
const H = 45;

/**
 * A project image that starts as chunky pixels and sharpens when its card is
 * hovered or focused. The pixels are drawn from the image itself, so new
 * projects need no extra files.
 */
const PixelCover = ({ src, fit }: PixelCoverProps) => {
  const canvas = useRef<HTMLCanvasElement>(null);

  const pixelate = (img: HTMLImageElement) => {
    // Hidden until now so the sharp version never flashes before the pixels.
    img.style.opacity = "1";
    const g = canvas.current?.getContext("2d");
    if (!g || !img.naturalWidth) return;
    const contain = fit.includes("object-contain");
    const scale = (contain ? Math.min : Math.max)(W / img.naturalWidth, H / img.naturalHeight);
    const w = img.naturalWidth * scale;
    const h = img.naturalHeight * scale;
    g.imageSmoothingQuality = "high";
    g.clearRect(0, 0, W, H);
    g.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
  };

  return (
    <div className="pixel-cover">
      <img
        src={src}
        alt=""
        loading="lazy"
        onLoad={(e) => pixelate(e.currentTarget)}
        className={`h-full w-full opacity-0 ${fit}`}
      />
      <canvas ref={canvas} width={W} height={H} aria-hidden="true" className={fit.includes("bg-white") ? "bg-white" : ""} />
    </div>
  );
};

export default PixelCover;
