"use client";

import { Award, Box, FlaskConical, MessageSquare } from "lucide-react";
import type { KpiTile } from "./types";

const ICON_MAP = {
  users: FlaskConical,
  box: Box,
  bag: Award,
  chat: MessageSquare,
} as const;

export function KpiStrip({ items }: { items: KpiTile[] }) {
  return (
    <section className="bui-kpi-grid" aria-label="Key learning metrics">
      {items.map((item) => {
        const Icon = ICON_MAP[item.icon];
        return (
          <article key={item.id} className="bui-kpi-card">
            <span className="bui-kpi-icon" aria-hidden="true">
              <Icon size={18} strokeWidth={1.85} />
            </span>
            <span className="bui-kpi-label">{item.label}</span>
            <div className="bui-metric-inline">
              <strong className="bui-kpi-val">{item.value}</strong>
              <span className={`bui-delta is-${item.tone}`}>{item.delta}</span>
            </div>
          </article>
        );
      })}
    </section>
  );
}

