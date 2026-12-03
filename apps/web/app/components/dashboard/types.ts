export type TimeRange = "Weekly" | "Monthly" | "Yearly";

export interface ModuleItem {
  id: string;
  name: string;
  when: string;
  tag: string;
  track: "BOSOQ Track" | "Chapter 01" | "Planned";
  href: string;
  image: string;
  initials: string;
}

export interface BarSeries {
  headline: string;
  delta: string;
  values: { month: string; value: number; runs: number }[];
}

export interface AreaSeries {
  headline: string;
  delta: string;
  values: { month: string; value: number; detail: string }[];
}

export interface HeatmapSeries {
  total: number;
  delta: string;
  stats: { value: string; label: string }[];
  cells: number[]; // 6 rows * 32 cols = 192 intensity levels (0..4)
}

export interface KpiTile {
  id: string;
  label: string;
  value: string;
  delta: string;
  tone: "positive" | "negative" | "neutral";
  icon: "users" | "box" | "bag" | "chat";
}

export type RunStage = "Waiting" | "Completed" | "Processing";
export type RunStatus = "Verified" | "Fault caught" | "Calibrating" | "Submitted";

export interface ExperimentRow {
  id: string;
  name: string;
  initials: string;
  avatarBg: string;
  avatarFg: string;
  image?: string;
  stage: RunStage;
  status: RunStatus;
  updated: string;
  score: string;
  scoreNum: number;
  chapter: string;
  module: string;
  href: string;
}
