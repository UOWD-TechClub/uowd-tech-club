// The overview tiles' small charts: plain SVG, drawn on the server, sized by
// their tile. Decorative: each tile states its figures in text.

const W = 200;
const H = 56;
const PAD = 5;

/** A line with a soft fill under it, ending in a dot on the latest value. */
export function Sparkline({ values }: { values: readonly number[] }) {
  if (values.length < 2) return null;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const span = max - min || 1;
  const points = values.map((value, i) => {
    const x = PAD + (i / (values.length - 1)) * (W - PAD * 2);
    // A flat series sits low in the box rather than on its top edge.
    const y = max === min ? H - PAD - 8 : H - PAD - ((value - min) / span) * (H - PAD * 2);
    return [x, y] as const;
  });
  const line = points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const [lastX, lastY] = points[points.length - 1];
  return (
    <svg className="adm-spark" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
      <polygon className="adm-spark-fill" points={`${PAD},${H} ${line} ${W - PAD},${H}`} />
      <polyline className="adm-spark-line" points={line} vectorEffect="non-scaling-stroke" />
      {/* A round cap on a zero-length line: unlike a circle, it stays round when the chart stretches. */}
      <line className="adm-spark-dot" x1={lastX} y1={lastY} x2={lastX} y2={lastY} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** A row of bars, one per group, for counts that have no history. */
export function MiniBars({ values }: { values: readonly number[] }) {
  if (!values.length) return null;
  const max = Math.max(...values, 1);
  const gap = 6;
  const width = (W - PAD * 2 - gap * (values.length - 1)) / values.length;
  return (
    <svg className="adm-spark" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
      {values.map((value, i) => {
        const height = Math.max(2, (value / max) * (H - PAD * 2));
        return (
          <rect
            key={i}
            className="adm-spark-bar"
            x={PAD + i * (width + gap)}
            y={H - PAD - height}
            width={width}
            height={height}
          />
        );
      })}
    </svg>
  );
}
