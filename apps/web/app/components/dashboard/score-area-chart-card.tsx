"use client";

import { motion } from "motion/react";
import { useState } from "react";
import type { AreaSeries, TimeRange } from "./types";

const RANGES: TimeRange[] = ["Weekly", "Monthly", "Yearly"];

function buildSmoothPath(points: { x: number; y: number }[]) {
  if (points.length === 0) return "";
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? i : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2 < points.length ? i + 2 : i + 1];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export function ScoreAreaChartCard({
  seriesByRange,
}: {
  seriesByRange: Record<TimeRange, AreaSeries>;
}) {
  const [range, setRange] = useState<TimeRange>("Weekly");
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const current = seriesByRange[range];
  const W = 440;
  const H = 180;
  const padTop = 14;
  const padBottom = 10;
  const maxVal = 100;

  const pts = current.values.map((v, i) => ({
    x: (i / (current.values.length - 1)) * W,
    y: padTop + (1 - v.value / maxVal) * (H - padTop - padBottom),
  }));

  const linePath = buildSmoothPath(pts);
  const areaPath = `${linePath} L ${W} ${H} L 0 ${H} Z`;
  const activePt = hoverIdx !== null ? pts[hoverIdx] : null;
  const activeVal = hoverIdx !== null ? current.values[hoverIdx] : null;

  return (
    <section className="bui-card bui-area-card" aria-label="Simulation mastery">
      <div className="bui-card-head">
        <div>
          <span className="bui-card-label">Simulation mastery</span>
          <div className="bui-metric-inline">
            <strong className="bui-card-big">{current.headline}</strong>
            <span className="bui-delta is-positive">{current.delta}</span>
          </div>
        </div>

        <div className="bui-range-tabs" role="tablist" aria-label="Mastery time range">
          {RANGES.map((r) => (
            <button
              key={r}
              type="button"
              role="tab"
              aria-selected={r === range}
              className={r === range ? "bui-range-tab is-active" : "bui-range-tab"}
              onClick={() => setRange(r)}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <div className="bui-area-chart-wrap">
        <div className="bui-y-axis bui-y-axis-area" aria-hidden="true">
          <span>100%</span>
          <span>66%</span>
          <span>33%</span>
          <span>0%</span>
        </div>

        <div className="bui-area-svg-box">
          {activePt && activeVal && (
            <div
              className="bui-area-tooltip"
              style={{
                left: `${Math.min(82, Math.max(14, (activePt.x / W) * 100))}%`,
                top: `${Math.max(4, (activePt.y / H) * 100 - 18)}%`,
              }}
            >
              <strong>{activeVal.value}%</strong>
              <span>
                {activeVal.month} · {activeVal.detail}
              </span>
            </div>
          )}

          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="bui-area-svg"
            preserveAspectRatio="none"
            onMouseLeave={() => setHoverIdx(null)}
          >
            <defs>
              <linearGradient id="buiLimeGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#84e600" stopOpacity="0.3" />
                <stop offset="100%" stopColor="#84e600" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            <motion.path
              key={`area-${range}`}
              d={areaPath}
              fill="url(#buiLimeGrad)"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.45 }}
            />
            <motion.path
              key={`line-${range}`}
              d={linePath}
              fill="none"
              stroke="#76d600"
              strokeWidth="2.4"
              strokeLinecap="round"
              initial={{ pathLength: 0.25, opacity: 0.5 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            />

            {activePt && (
              <>
                <line
                  x1={activePt.x}
                  y1={activePt.y}
                  x2={activePt.x}
                  y2={H}
                  stroke="#76d600"
                  strokeDasharray="3 3"
                  strokeOpacity="0.55"
                />
                <circle
                  cx={activePt.x}
                  cy={activePt.y}
                  r="5"
                  fill="#76d600"
                  stroke="#ffffff"
                  strokeWidth="2"
                />
              </>
            )}

            {/* Invisible hover hit zones */}
            {pts.map((p, idx) => (
              <rect
                key={current.values[idx].month}
                x={p.x - W / 24}
                y={0}
                width={W / 12}
                height={H}
                fill="transparent"
                onMouseEnter={() => setHoverIdx(idx)}
              />
            ))}
          </svg>

          <div className="bui-area-months">
            {current.values.map((v) => (
              <span key={v.month} className="bui-x-label">
                {v.month}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

