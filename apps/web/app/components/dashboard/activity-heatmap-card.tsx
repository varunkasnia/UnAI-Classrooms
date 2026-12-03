"use client";

import { useState } from "react";
import type { HeatmapSeries, TimeRange } from "./types";

const RANGES: TimeRange[] = ["Weekly", "Monthly", "Yearly"];
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function ActivityHeatmapCard({
  seriesByRange,
}: {
  seriesByRange: Record<TimeRange, HeatmapSeries>;
}) {
  const [range, setRange] = useState<TimeRange>("Weekly");
  const [hoveredCell, setHoveredCell] = useState<number | null>(null);

  const current = seriesByRange[range];

  return (
    <section
      className="bui-card bui-heatmap-card"
      aria-label="Lab activity this year"
    >
      <div className="bui-card-head">
        <div>
          <span className="bui-card-label">Lab activity this year</span>
          <div className="bui-metric-inline">
            <strong className="bui-card-big">{current.total}</strong>
            <span className="bui-delta is-positive">{current.delta}</span>
          </div>
        </div>
      </div>

      <div className="bui-contrib-stats">
        {current.stats.map((st) => (
          <div key={st.label} className="bui-contrib-tile">
            <strong>{st.value}</strong>
            <span>{st.label}</span>
          </div>
        ))}
      </div>

      <div className="bui-heatmap-bar">
        <span className="bui-heatmap-title">
          Activity
          {hoveredCell !== null && (
            <small className="bui-heatmap-hover">
              {" "}
              · {current.cells[hoveredCell] * 3 + 1} verified ticks
            </small>
          )}
        </span>
        <div className="bui-range-tabs bui-range-compact" role="tablist">
          {RANGES.map((r) => (
            <button
              key={r}
              type="button"
              role="tab"
              aria-selected={r === range}
              className={
                r === range ? "bui-range-tab is-active" : "bui-range-tab"
              }
              onClick={() => setRange(r)}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <div className="bui-heatmap-grid" role="img" aria-label="Annual lab activity heatmap">
        {current.cells.map((level, idx) => (
          <span
            key={idx}
            className={`bui-heat-cell lv-${level}`}
            onMouseEnter={() => setHoveredCell(idx)}
            onMouseLeave={() => setHoveredCell(null)}
          />
        ))}
      </div>

      <div className="bui-area-months">
        {MONTHS.map((m) => (
          <span key={m} className="bui-x-label">
            {m}
          </span>
        ))}
      </div>
    </section>
  );
}

