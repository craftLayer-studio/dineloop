"use client";

import { useId } from "react";
import { arcParts, wedge } from "./dial-paths";
import css from "./dials.module.css";

const TICKS = Array.from({ length: 8 }, (_, i) => i * 45);

/** Share of a whole as a kitchen timer. The count and its label stand next to it in text, so the drawing is silent. */
export function Dial({ share, tone }: { share: number; tone: "butter" | "sky" | "paper" | "accent" }) {
  return (
    <svg viewBox="0 0 100 100" className={`${css.dial} ${css[tone]}`} aria-hidden="true">
      {TICKS.map((angle) => (
        <line key={angle} x1="50" y1="4" x2="50" y2={angle % 90 === 0 ? 11 : 9} transform={`rotate(${angle} 50 50)`} className={css.dialTick} />
      ))}
      <circle cx="50" cy="50" r="36" className={css.dialFace} />
      <path d={wedge(share)} className={css.dialWedge} />
      <line x1="50" y1="4" x2="50" y2="50" className={css.dialHand} />
      <circle cx="50" cy="50" r="2.6" className={css.dialPin} />
    </svg>
  );
}

export interface GaugePart {
  label: string;
  count: number;
  tone: "busy" | "calling" | "free";
}

/** Half-circle split by count, with the counts written under it. */
export function ArcGauge({ value, label, parts }: { value: string; label: string; parts: GaugePart[] }) {
  const hatch = useId();
  const arc = arcParts(parts.map((p) => p.count));
  return (
    <div className={css.gauge}>
      <div className={css.gaugePlot}>
        <svg viewBox="0 0 200 108" aria-hidden="true">
          <defs>
            <pattern id={hatch} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="5" className={css.hatch} />
            </pattern>
          </defs>
          {parts.map((p, i) =>
            p.count === 0 ? null : (
              <g key={p.label} className={css[p.tone]}>
                <path d="M22 100A78 78 0 0 1 178 100" pathLength="100" fill="none" stroke={p.tone === "free" ? "none" : `url(#${hatch})`} strokeWidth="20" strokeDasharray={`${Math.max(0, arc[i].length - 1)} 200`} strokeDashoffset={-arc[i].from} />
                <path d="M10 100A90 90 0 0 1 190 100" pathLength="100" className={css.gaugeLine} strokeDasharray={`${Math.max(0, arc[i].length - 1)} 200`} strokeDashoffset={-arc[i].from} />
              </g>
            ),
          )}
        </svg>
        <p className={css.gaugeValue}>
          {value}
          <span>{label}</span>
        </p>
      </div>
      <dl className={css.gaugeKey}>
        {parts.map((p) => (
          <div key={p.label}>
            <dt>
              <i className={css[p.tone]} aria-hidden="true" />
              {p.label}
            </dt>
            <dd>{p.count}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** One share as a ring, with the percentage in its middle. */
export function Ring({ share, value }: { share: number; value: string }) {
  const filled = Math.min(1, Math.max(0, share)) * 100;
  return (
    <div className={css.ring}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="43" className={css.ringTrack} />
        {filled > 0 ? <circle cx="50" cy="50" r="43" pathLength="100" className={css.ringFill} strokeDasharray={`${filled} 200`} transform="rotate(-90 50 50)" /> : null}
      </svg>
      <p>{value}</p>
    </div>
  );
}
