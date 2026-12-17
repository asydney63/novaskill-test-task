import { memo, useId } from "react";
import { PERIODS, type PeriodId, fmt } from "../data/report";

interface Props {
  readonly selected: PeriodId;
  readonly onSelect: (p: PeriodId) => void;
}

const W = 600;
const H = 320;
const M = { top: 28, right: 46, bottom: 40, left: 46 };
const PW = W - M.left - M.right;
const PH = H - M.top - M.bottom;
const Y_MAX = 250;
const Y1_MAX = 25;

/** Лёгкий SVG-график без внешних библиотек: столбцы — тёплые контакты, линия — горячие заявки */
function DynamicsChartBase({ selected, onSelect }: Props) {
  const titleId = useId();
  const slot = PW / PERIODS.length;
  const barW = Math.min(72, slot * 0.42);
  const cx = (i: number) => M.left + slot * i + slot / 2;
  const yWarm = (v: number) => M.top + PH - (v / Y_MAX) * PH;
  const yHot = (v: number) => M.top + PH - (v / Y1_MAX) * PH;
  const linePts = PERIODS.map((p, i) => `${cx(i)},${yHot(p.hot)}`).join(" ");
  const ticks = [0, 50, 100, 150, 200, 250];
  const ticks1 = [0, 5, 10, 15, 20, 25];

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-labelledby={titleId} id="chart-dynamics">
      <title id={titleId}>Тёплые контакты и горячие заявки в день по месяцам: июнь, июль, август</title>
      {ticks.map((t, k) => (
        <g key={t}>
          <line x1={M.left} x2={W - M.right} y1={yWarm(t)} y2={yWarm(t)} stroke="#d3d7df" strokeWidth={1} />
          <text x={M.left - 8} y={yWarm(t) + 4} textAnchor="end" fontSize={12} fill="#565b66">
            {t}
          </text>
          <text x={W - M.right + 8} y={yWarm(t) + 4} textAnchor="start" fontSize={12} fill="#565b66">
            {ticks1[k]}
          </text>
        </g>
      ))}
      {PERIODS.map((p, i) => {
        const active = p.id === selected;
        const y = yWarm(p.warm);
        return (
          <g
            key={p.id}
            onClick={() => onSelect(p.id)}
            style={{ cursor: "pointer" }}
            role="button"
            tabIndex={0}
            aria-pressed={active}
            aria-label={`${p.name}: ${p.warm} тёплых контактов и ${p.hot} горячих заявок в день`}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelect(p.id);
              }
            }}
          >
            {/* широкая невидимая зона клика */}
            <rect x={M.left + slot * i} y={M.top - 10} width={slot} height={PH + 40} fill="transparent" />
            <rect
              x={cx(i) - barW / 2}
              y={y}
              width={barW}
              height={M.top + PH - y}
              rx={12}
              fill={active ? "#1d1d1f" : "#c3c9d4"}
              style={{ transition: "fill .25s" }}
            />
            <text x={cx(i)} y={y - 9} textAnchor="middle" fontSize={15} fontWeight={700} fill="#1d1d1f">
              {p.warm}
            </text>
            <text x={cx(i)} y={H - 14} textAnchor="middle" fontSize={13} fontWeight={active ? 700 : 500} fill={active ? "#1d1d1f" : "#565b66"}>
              {p.name}
            </text>
          </g>
        );
      })}
      <polyline points={linePts} fill="none" stroke="#0a5cc7" strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" pointerEvents="none" />
      {PERIODS.map((p, i) => {
        const active = p.id === selected;
        const x = cx(i);
        const y = yHot(p.hot);
        return (
          <g key={p.id} pointerEvents="none">
            <circle cx={x} cy={y} r={active ? 8 : 5.5} fill="#0a5cc7" stroke="#e9ebf0" strokeWidth={2.5} />
            <g transform={`translate(${x + 13} ${y - 11})`}>
              <rect width={34} height={22} rx={11} fill="#ffffff" stroke="#0a5cc7" strokeWidth={1.5} />
              <text x={17} y={15.5} textAnchor="middle" fontSize={13} fontWeight={800} fill="#0a5cc7">
                {fmt(p.hot)}
              </text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}

export const DynamicsChart = memo(DynamicsChartBase);
