import { useEffect, useRef, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import "./city.css";

/** A picture redrawn at the city's pixel size. `w` and `h` count big pixels; `dot` is how large each one is. */
export const PixelPicture = ({ src, w, h, dot = 3, whole = false, paper = false, alt = "", fluid = false }: { src: string; w: number; h: number; dot?: number; whole?: boolean; paper?: boolean; alt?: string; fluid?: boolean }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const image = new Image();
    let live = true;
    image.onload = () => {
      const c = ref.current?.getContext("2d");
      if (!live || !c) return;
      c.fillStyle = paper ? "#fff" : "#241820";
      c.fillRect(0, 0, w, h);
      c.imageSmoothingQuality = "high";
      const k = (whole ? Math.min : Math.max)(w / image.naturalWidth, h / image.naturalHeight);
      const iw = image.naturalWidth * k, ih = image.naturalHeight * k;
      c.drawImage(image, (w - iw) / 2, (h - ih) / 2, iw, ih);
    };
    image.src = src;
    return () => { live = false; };
  }, [src, w, h, whole, paper]);
  return (
    <canvas ref={ref} width={w} height={h} className="sign-picture shrink-0" style={fluid ? { width: "calc(100% - 8px)" } : { width: w * dot, height: h * dot }}
      {...(alt ? { role: "img", "aria-label": alt } : { "aria-hidden": true })} />
  );
};

/** The lamp-lit signboard every place opens onto. */
export const Sign = ({ title, about, onBack, actions, children }: { title: string; about?: string; onBack?: () => void; actions?: ReactNode; children?: ReactNode }) => {
  // The words take the keyboard, so the arrow keys scroll them straight away.
  const words = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!words.current?.contains(document.activeElement)) words.current?.focus({ preventScroll: true });
  }, []);
  return (
  <div className="sign-board">
    <div className="sign-stone">
      <div className="sign-face">
        <div className="sign-plate">
          <Dialog.Title className={title.length > 24 ? "sign-long" : undefined}>{title}</Dialog.Title>
          <div className="flex shrink-0 gap-2">
            {onBack && <button type="button" className="key" onClick={onBack}>Back</button>}
            <Dialog.Close className="key" aria-label="Close">
              <span className="[@media(pointer:coarse)]:hidden">Esc</span><span className="hidden [@media(pointer:coarse)]:inline">Close</span>
            </Dialog.Close>
          </div>
        </div>
        <div className="sign-tiles" />
        <div className="sign-body" ref={words} tabIndex={0} role="group" aria-label={title}>
          <Dialog.Description className={about ? "sign-lead" : "sr-only"}>{about ?? title}</Dialog.Description>
          {children}
        </div>
        {actions && <div className="sign-actions">{actions}</div>}
      </div>
    </div>
  </div>
  );
};
