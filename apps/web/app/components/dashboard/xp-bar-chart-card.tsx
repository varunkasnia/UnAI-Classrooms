"use client";

import { motion } from "motion/react";
import { useState } from "react";
import type { BarSeries, TimeRange } from "./types";

const RANGES: TimeRange[] = ["Weekly", "Monthly", "Yearly"];

export function XpBarChartCard({
  seriesByRange,
}: {
  seriesByRange: Record<TimeRange, BarSeries>;
}) {
  const [range, setRange] = useState<TimeRange>("Weekly");
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const current = seriesByRange[range];
  const maxVal = Math.max(...current.values.map((v) => v.value), 100);

  return (
    <section className="bui-card bui-bar-card" aria-label="Lab XP earned">
      <div className="bui-card-head">
        <div>
          <span className="bui-card-label">Lab XP earned</span>
          <div className="bui-metric-inline">
            <strong className="bui-card-big">{current.headline}</strong>
            <span className="bui-delta is-positive">{current.delta}</span>
          </div>
        </div>

        <div className="bui-range-tabs" role="tablist" aria-label="XP time range">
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

      <div className="bui-bar-chart-wrap">
        <div className="bui-y-axis" aria-hidden="true">
          <span>10K</span>
          <span>5K</span>
          <span>3K</span>
          <span>0</span>
        </div>

        <div className="bui-bars-area">
          {current.values.map((item, idx) => {
            const pct = Math.max(14, Math.round((item.value / maxVal) * 100));
            const isHovered = hoveredIdx === idx;
            return (
              <div
                key={item.month}
                className="bui-bar-col"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              >
                <div className="bui-bar-track">
                  {isHovered && (
                    <div className="bui-chart-tooltip" role="tooltip">
                      <strong>{item.value.toLocaleString()} XP</strong>
                      <span>
                        {item.month} · {item.runs} runs
                      </span>
                    </div>
                  )}
                  <motion.div
                    className={`bui-bar-fill ${isHovered ? "is-hovered" : ""}`}
                    initial={false}
                    animate={{ height: `${pct}%` }}
                    transition={{
                      type: "spring",
                      stiffness: 280,
                      damping: 26,
                    }}
                  />
                </div>
                <span className="bui-x-label">{item.month}</span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

