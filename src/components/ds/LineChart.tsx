import { ar } from "@/lib/format";
import { isEn, t } from "@/lib/i18n";
import styles from "./LineChart.module.css";

/**
 * Figma: Line Chart (RTL=True): Basic/Primary line, soft accent area, grey grid,
 * month labels rotated under the chart, value labels on the right.
 */
export function LineChart({
  points,
  labels,
  max = 100,
  ticks = [0, 20, 40, 60, 80, 100],
  formatTick = (v: number) => t("{0}٪", ar(v)),
  ariaLabel,
}: {
  points: number[];
  labels: string[];
  max?: number;
  ticks?: number[];
  formatTick?: (v: number) => string;
  ariaLabel: string;
}) {
  const w = 440;
  const h = 180;
  const n = points.length;
  // RTL: first month on the right.
  // RTL: first month on the right; LTR: on the left.
  const step = (i: number) => (i * w) / Math.max(1, n - 1);
  const x = (i: number) => (isEn() ? step(i) : w - step(i));
  const y = (v: number) => h - (v / max) * h;
  const line = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(p).toFixed(1)}`).join(" ");
  const area = `${line} L${x(n - 1)},${h} L${x(0)},${h} Z`;

  return (
    <figure className={styles.chart} aria-label={ariaLabel}>
      <div className={styles.plot}>
        <div className={styles.yAxis}>
          {[...ticks].reverse().map((t) => (
            <span key={t}>{formatTick(t)}</span>
          ))}
        </div>
        <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className={styles.svg} role="img">
          <defs>
            <linearGradient id="tn-area" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="var(--basic-accent)" stopOpacity="0.18" />
              <stop offset="100%" stopColor="var(--basic-accent)" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          {ticks.map((t) => (
            <line key={t} x1={0} x2={w} y1={y(t)} y2={y(t)} className={styles.grid} />
          ))}
          <path d={area} fill="url(#tn-area)" />
          <path d={line} className={styles.line} vectorEffect="non-scaling-stroke" />
          {points.map((p, i) => (
            <title key={i}>{`${labels[i]}: ${p}`}</title>
          ))}
        </svg>
      </div>
      <div className={styles.xAxis}>
        {labels.map((l) => (
          <span key={l}>{l}</span>
        ))}
      </div>
    </figure>
  );
}
