"use client";

import { Award, BookOpen, Box, Layers } from "lucide-react";
import type { DashboardStat } from "./types";

const ICONS = {
  book: BookOpen,
  layers: Layers,
  box: Box,
  award: Award,
} as const;

export function StatCards({ stats }: { stats: DashboardStat[] }) {
  return (
    <section className="bosoq-kpi-grid" aria-label="Learning statistics">
      {stats.map((stat) => {
        const Icon = ICONS[stat.icon];
        return (
          <article key={stat.id} className="bosoq-kpi-card">
            <span className={`bosoq-kpi-icon kpi-${stat.tone}`} aria-hidden="true">
              <Icon size={20} strokeWidth={1.9} />
            </span>
            <div className="bosoq-kpi-copy">
              <strong>{stat.value}</strong>
              <span>{stat.label}</span>
            </div>
          </article>
        );
      })}
    </section>
  );
}

