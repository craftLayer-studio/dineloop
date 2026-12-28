const CENTRE = 50;
const RADIUS = 30;

/** Pie slice of a 100 x 100 dial: from twelve o'clock, clockwise, for a share between 0 and 1. */
export function wedge(share: number): string {
  if (!(share > 0)) return "";
  const top = CENTRE - RADIUS;
  if (share >= 1) return `M${CENTRE} ${top}A${RADIUS} ${RADIUS} 0 1 1 ${CENTRE} ${CENTRE + RADIUS}A${RADIUS} ${RADIUS} 0 1 1 ${CENTRE} ${top}Z`;
  const angle = share * 2 * Math.PI;
  const x = Number((CENTRE + RADIUS * Math.sin(angle)).toFixed(2));
  const y = Number((CENTRE - RADIUS * Math.cos(angle)).toFixed(2));
  return `M${CENTRE} ${CENTRE}L${CENTRE} ${top}A${RADIUS} ${RADIUS} 0 ${share > 0.5 ? 1 : 0} 1 ${x} ${y}Z`;
}

export interface ArcPart {
  /** Percent of the arc before this part. */
  from: number;
  length: number;
}

/** Counts laid end to end along an arc of length 100. */
export function arcParts(counts: number[]): ArcPart[] {
  const total = counts.reduce((sum, n) => sum + n, 0);
  return counts.map((n, i) => {
    const before = counts.slice(0, i).reduce((sum, x) => sum + x, 0);
    return total === 0 ? { from: 0, length: 0 } : { from: (before / total) * 100, length: (n / total) * 100 };
  });
}
