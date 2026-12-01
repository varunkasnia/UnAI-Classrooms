"use client";

import { Play } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

export function ContinueLearningCard({
  title,
  activeModule,
  totalModules,
  progress,
  resumeHref,
  outlineHref,
  primaryLabel,
}: {
  title: string;
  activeModule: number;
  totalModules: number;
  progress: number;
  resumeHref: string;
  outlineHref: string;
  primaryLabel: string;
}) {
  const clamped = Math.max(0, Math.min(100, progress));
  return (
    <section className="bosoq-hero-card" aria-label="Continue learning">
      <Image
        src="/images/hero-rover.jpg"
        alt="Four-wheel educational robotics rover with white chassis, ultrasonic sensors, and electronics deck"
        fill
        className="bosoq-hero-bg"
        priority
        unoptimized
      />
      <div className="bosoq-hero-scrim" aria-hidden="true" />
      <div className="bosoq-hero-copy">
        <span className="bosoq-hero-kicker">Continue Learning</span>
        <h2>{title}</h2>
        <p className="bosoq-hero-sub">
          Module {activeModule} of {totalModules} · {clamped}% complete
        </p>
        <div
          className="bosoq-hero-bar"
          role="progressbar"
          aria-label="Course module progress"
          aria-valuenow={clamped}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div style={{ width: `${Math.max(clamped, 4)}%` }} />
        </div>
        <div className="bosoq-hero-actions">
          <Link href={resumeHref} className="bosoq-btn-primary">
            <Play size={14} fill="currentColor" aria-hidden="true" />
            {primaryLabel}
          </Link>
          <Link href={outlineHref} className="bosoq-btn-ghost">
            View Outline
          </Link>
        </div>
      </div>
    </section>
  );
}

