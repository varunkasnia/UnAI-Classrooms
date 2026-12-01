export type DashboardStat = {
  id: string;
  label: string;
  value: string;
  icon: "book" | "layers" | "box" | "award";
  tone: "violet" | "blue" | "indigo" | "amber";
};

export type DashboardLabCard = {
  id: string;
  title: string;
  level: "Beginner" | "Intermediate" | "Advanced";
  badgeTone: "green" | "purple" | "pink" | "blue";
  href: string;
  image: string;
  alt: string;
};

export type DashboardProjectRow = {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  workshopHref: string;
  image: string;
  alt: string;
};

export type DashboardViewData = {
  firstName: string;
  fullName: string;
  roleLabel: string;
  labsCompleted: number;
  totalLabs: number;
  overallProgress: number;
  projectsBuilt: number;
  certificatesEarned: number;
  modulesCompleted: number;
  hoursLearned: number;
  activeCourseTitle: string;
  activeModule: number;
  totalModules: number;
  resumeHref: string;
  outlineHref: string;
  primaryCtaLabel: string;
  pathTitle: string;
  pathMeta: string;
  projectsHref: string;
  projects: DashboardProjectRow[];
  isPreview: boolean;
};

