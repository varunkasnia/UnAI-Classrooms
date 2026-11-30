"use client";

import { useQuery } from "@tanstack/react-query";
import { Hand } from "lucide-react";
import { useSyncExternalStore, type ReactNode } from "react";
import { api, session, type Attempt, type Course } from "../api";
import { ContinueLearningCard } from "./dashboard/continue-learning-card";
import { ExploreLabs } from "./dashboard/explore-labs";
import { LearningPathCard } from "./dashboard/learning-path-card";
import { ProgressCard } from "./dashboard/progress-card";
import { ProjectsCard } from "./dashboard/projects-card";
import { StatCards } from "./dashboard/stat-cards";
import type {
  DashboardLabCard,
  DashboardProjectRow,
  DashboardStat,
} from "./dashboard/types";

const EXPLORE_LABS: DashboardLabCard[] = [
  {
    id: "rover",
    title: "Build a Rover",
    level: "Beginner",
    badgeTone: "green",
    href: "/lab",
    image: "/images/lab-rover.jpg",
    alt: "Four-wheel Arduino educational robotics rover",
  },
  {
    id: "arm",
    title: "Robotic Arm",
    level: "Intermediate",
    badgeTone: "purple",
    href: "/catalog#chapter-02",
    image: "/images/lab-arm.jpg",
    alt: "Six-DOF educational desktop robotic arm",
  },
  {
    id: "quadruped",
    title: "Quadruped Bot",
    level: "Advanced",
    badgeTone: "pink",
    href: "/catalog#chapter-05",
    image: "/images/lab-quadruped.jpg",
    alt: "Four-legged quadruped robotics platform",
  },
  {
    id: "drone",
    title: "Build a Drone",
    level: "Intermediate",
    badgeTone: "blue",
    href: "/catalog#chapter-12",
    image: "/images/lab-drone.jpg",
    alt: "Autonomous educational quadcopter drone",
  },
];

function formatWhen(value?: string) {
  if (!value) return "Updated recently";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Updated recently";
  const diffDays = Math.floor((Date.now() - date.getTime()) / 86400000);
  if (diffDays <= 0) return "Updated today";
  if (diffDays === 1) return "Updated yesterday";
  if (diffDays < 30) return `Updated ${diffDays} days ago`;
  return `Updated ${date.toLocaleDateString(undefined, { month: "short", day: "numeric" })}`;
}

const emptySubscribe = () => () => {};
function useLoggedInPreview() {
  return useSyncExternalStore(
    emptySubscribe,
    () =>
      new URLSearchParams(window.location.search).get("preview") ===
      "logged-in",
    () => false,
  );
}

export function HomeLanding({ fallback }: { fallback: ReactNode }) {
  const identity = useQuery({ queryKey: ["session"], queryFn: session });
  const preview = useLoggedInPreview();

  const user =
    identity.data?.user ||
    (preview
      ? { id: "preview", name: "Bhaumik Sharma", role: "student" as const }
      : null);

  const isRealStudent = identity.data?.user?.role === "student";

  const course = useQuery({
    queryKey: ["course"],
    queryFn: () => api<Course>("course/"),
    enabled: isRealStudent,
  });

  const attempts = useQuery({
    queryKey: ["experiments", 0],
    queryFn: () =>
      api<{ results: Attempt[]; next: number | null }>("experiments/?offset=0"),
    enabled: isRealStudent,
  });

  if (!preview && (identity.isPending || !user)) {
    return <>{fallback}</>;
  }

  const firstName = user?.name?.trim().split(/\s+/)[0] || "Bhaumik";
  const chapters = course.data?.chapters ?? [];
  const totalChapters = preview ? 7 : chapters.length || 15;
  const chapter01 = chapters.find((c) => c.number === 1);
  const completedChapters = chapters.filter((c) => c.complete).length;
  const readChapters = chapters.filter((c) => c.read).length;
  const attemptsList = attempts.data?.results ?? [];
  const verifiedRuns = attemptsList.filter(
    (a) =>
      a.results?.verified_pass ||
      (a.results?.goal > 0 && a.results?.correct >= a.results?.goal),
  ).length;

  const labsCompleted = preview ? 3 : verifiedRuns;
  const modulesCompleted = preview ? 6 : readChapters;
  const projectsBuilt = preview ? 6 : attemptsList.length;
  const certificatesEarned = preview ? 1 : completedChapters > 0 ? 1 : 0;

  const chapter01Progress =
    (chapter01?.read ? 35 : 0) +
    (attemptsList.length > 0 ? 35 : 0) +
    (chapter01?.complete || verifiedRuns > 0 ? 30 : 0);

  const overallProgress = preview
    ? 42
    : completedChapters > 1
      ? Math.min(100, Math.round((completedChapters / totalChapters) * 100))
      : chapter01Progress;

  const hoursLearned = preview
    ? 18
    : Math.max(
        0,
        Math.round((readChapters * 1.5 + attemptsList.length * 0.5) * 10) / 10,
      );

  const activeModule = preview ? 3 : Math.max(1, completedChapters + 1);
  const isStudent = user?.role === "student";
  const resumeHref = isStudent ? "/lab" : "/studio";
  const outlineHref = isStudent ? "/learn/1" : "/catalog#chapter-01";
  const projectsHref = isStudent ? "/submissions" : "/studio";

  const stats: DashboardStat[] = [
    {
      id: "labs",
      value: String(labsCompleted),
      label: "Labs Completed",
      icon: "book",
      tone: "violet",
    },
    {
      id: "progress",
      value: `${overallProgress}%`,
      label: "Overall Progress",
      icon: "layers",
      tone: "blue",
    },
    {
      id: "projects",
      value: String(projectsBuilt),
      label: "Projects Built",
      icon: "box",
      tone: "indigo",
    },
    {
      id: "certs",
      value: String(certificatesEarned),
      label: "Certificate Earned",
      icon: "award",
      tone: "amber",
    },
  ];

  const projectRows: DashboardProjectRow[] =
    attemptsList.length > 0
      ? attemptsList.slice(0, 2).map((attempt, idx) => ({
          id: String(attempt.id),
          title: `Sorting Cell Run #${attemptsList.length - idx}`,
          subtitle: `${attempt.results.correct}/${attempt.results.goal} sorted · ${formatWhen(attempt.created)}`,
          href: `/submissions?attempt=${attempt.id}`,
          workshopHref: "/lab",
          image: idx % 2 === 0 ? "/images/lab-rover.jpg" : "/images/lab-arm.jpg",
          alt: "Recent robotics experiment thumbnail",
        }))
      : [
          {
            id: "rover-build",
            title: "Obstacle Avoiding Rover",
            subtitle: preview ? "Updated 2 days ago" : "Ready in Chapter 01 lab",
            href: resumeHref,
            workshopHref: resumeHref,
            image: "/images/lab-rover.jpg",
            alt: "Obstacle Avoiding Rover thumbnail",
          },
          {
            id: "arm-build",
            title: "Pick & Place Arm",
            subtitle: preview ? "Updated 5 days ago" : "Chapter 01 sorting track",
            href: "/catalog#chapter-02",
            workshopHref: resumeHref,
            image: "/images/lab-arm.jpg",
            alt: "Pick & Place Arm thumbnail",
          },
        ];

  return (
    <div className="bosoq-dashboard">
      <div className="bosoq-main-col">
        <header className="bosoq-welcome">
          <h1>
            Welcome back, {firstName}
            <span className="bosoq-wave-icon" aria-hidden="true">
              <Hand size={26} strokeWidth={2.1} />
            </span>
          </h1>
          <p>Continue your robotics journey and build something new today.</p>
        </header>

        <StatCards stats={stats} />

        <ContinueLearningCard
          title="Build a Rover"
          activeModule={activeModule}
          totalModules={totalChapters}
          progress={overallProgress}
          resumeHref={resumeHref}
          outlineHref={outlineHref}
          primaryLabel={isStudent ? "Resume Lab" : "Open Studio"}
        />

        <ExploreLabs labs={EXPLORE_LABS} />
      </div>

      <aside className="bosoq-side-col" aria-label="Progress and projects">
        <ProgressCard
          overallProgress={overallProgress}
          labsCompleted={labsCompleted}
          totalLabs={totalChapters}
          modulesCompleted={modulesCompleted}
          hoursLearned={hoursLearned}
        />

        <LearningPathCard
          title="Robotics Foundations"
          meta={
            preview
              ? "4 Labs · 18 Hours"
              : `${totalChapters} Chapters · Chapter 01 Live`
          }
        />

        <ProjectsCard projects={projectRows} viewAllHref={projectsHref} />
      </aside>
    </div>
  );
}
