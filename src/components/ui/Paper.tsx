/** Paper goods for the public pages and the guest menu: tape, taped photos, cut-out stickers, doodles, phones. */
import type { CSSProperties, ReactNode } from "react";
import css from "./paper.module.css";

const tilt = (deg: number, name = "--lean") => ({ [name]: `${deg}deg` }) as CSSProperties;

/** Outline of a circle cut by hand: a fixed wobble, so the server and the browser draw the same one. */
const CUT = (() => {
  const steps = 44;
  const points = Array.from({ length: steps }, (_, i) => {
    const angle = (i / steps) * Math.PI * 2;
    const radius = 48.2 + Math.sin(i * 12.9898) * 1.5;
    return `${(50 + Math.cos(angle) * radius).toFixed(1)} ${(50 + Math.sin(angle) * radius).toFixed(1)}`;
  });
  return `M${points.join("L")}Z`;
})();

/** A dish cut out of its photo, with the white rim of a sticker. */
export function DishSticker({ src, alt = "", lean = 0, className = "" }: { src: string; alt?: string; lean?: number; className?: string }) {
  return (
    <span className={`${css.sticker} ${className}`} style={tilt(lean)}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <path d={CUT} fill="#fff" />
      </svg>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} loading="lazy" />
    </span>
  );
}

export function Tape({ tiltBy = -4 }: { tiltBy?: number }) {
  return <span className={css.tape} style={tilt(tiltBy, "--tilt")} aria-hidden="true" />;
}

export function TapedPhoto({ src, alt = "", lean = 0, tape = -4, className = "", children }: { src: string; alt?: string; lean?: number; tape?: number; className?: string; children?: ReactNode }) {
  return (
    <figure className={`${css.taped} ${className}`} style={tilt(lean)}>
      <Tape tiltBy={tape} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} loading="lazy" />
      {children}
    </figure>
  );
}

const DOODLES = {
  chai: {
    size: [64, 88],
    outline: "M14 26h36l-5 52a4 4 0 0 1-4 4H23a4 4 0 0 1-4-4L14 26Z",
    lines: "M15.5 40h33M23 46l2 30M32 46v30M41 46l-2 30M24 18c-3-4 3-6 0-11M33 18c-3-4 3-6 0-11M42 18c-3-4 3-6 0-11",
  },
  samosa: {
    size: [88, 76],
    outline: "M43 9c3-3 7-2 9 1l27 45c4 7 0 13-8 13H17C9 68 5 61 9 54L43 9Z",
    lines: "M14 58c8 4 14-1 20 2s12 1 18-1 14 3 22-1M46 20l5 8M37 34l6 9M57 37l5 9M28 47l5 5M46 49l5 5",
  },
  chilli: {
    size: [92, 66],
    outline: "M16 22c9-5 17 0 22 8 8 13 24 18 44 13-9 15-35 20-52 8C18 43 11 31 16 22Z",
    lines: "M18 21c-1-6-5-9-10-10M24 27c3 11 13 19 26 22M15 23c4-2 8-1 11 2",
  },
} as const;

/** Ink drawing on a white sticker: chai glass, samosa or chilli. */
export function Doodle({ kind, lean = 0, className = "" }: { kind: keyof typeof DOODLES; lean?: number; className?: string }) {
  const { size, outline, lines } = DOODLES[kind];
  const round = { strokeLinecap: "round", strokeLinejoin: "round" } as const;
  return (
    <svg viewBox={`-6 -6 ${size[0] + 12} ${size[1] + 12}`} fill="none" aria-hidden="true" className={`${css.doodle} ${className}`} style={tilt(lean)}>
      <path d={`${outline}${lines}`} stroke="#fff" strokeWidth="13" {...round} />
      <path d={outline} fill="#fff" stroke="#17120e" strokeWidth="2.6" {...round} />
      <path d={lines} stroke="#17120e" strokeWidth="2.2" {...round} />
    </svg>
  );
}

/** A real screen of the demo in a phone. `src` is a 390-wide screenshot from public/demo/screens. */
export function Phone({ src, alt, className = "", eager = false }: { src: string; alt: string; className?: string; eager?: boolean }) {
  return (
    <span className={`${css.device} ${className}`}>
      <span className={css.deviceScreen}>
        <span className={css.island} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} width={780} height={1560} loading={eager ? "eager" : "lazy"} />
      </span>
    </span>
  );
}

/** A real screen of the demo on a laptop or a wall. */
export function Monitor({ src, alt, className = "" }: { src: string; alt: string; className?: string }) {
  return (
    <span className={`${css.monitor} ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} width={1800} height={1125} loading="lazy" />
    </span>
  );
}
