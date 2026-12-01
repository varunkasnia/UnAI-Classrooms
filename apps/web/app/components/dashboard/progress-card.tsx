"use client";

import { Clock3, FlaskConical, Layers } from "lucide-react";

export function ProgressCard({
  overallProgress,
  labsCompleted,
  totalLabs,
  modulesCompleted,
  hoursLearned,
}: {
  overallProgress: number;
  labsCompleted: number;
  totalLabs: number;
  modulesCompleted: number;
  hoursLearned: number;
}) {
  const clamped = Math.max(0, Math.min(100, overallProgress));
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <section className="bosoq-side-card" aria-label="Your Progress">
      <h3>Your Progress</h3>
      <div className="bosoq-progress-body">
        <div
          className="bosoq-ring-wrap"
          role="progressbar"
          aria-label="Course progress"
          aria-valuenow={clamped}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <svg viewBox="0 0 136 136" className="bosoq-ring" aria-hidden="true">
            <defs>
              <linearGradient id="bosoqProgressGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#8b5cf6" />
                <stop offset="100%" stopColor="#7c3aed" />
              </linearGradient>
            </defs>
            <circle cx="68" cy="68" r={radius} className="bosoq-ring-track" />
            <circle
              cx="68"
              cy="68"
              r={radius}
              className="bosoq-ring-fill"
              stroke="url(#bosoqProgressGrad)"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
            />
          </svg>
          <div className="bosoq-ring-label">
            <strong>{clamped}%</strong>
            <span>Course Progress</span>
          </div>
        </div>
        <ul className="bosoq-progress-stats">
          <li>
            <span className="stat-dot violet" aria-hidden="true">
              <FlaskConical size={16} strokeWidth={1.9} />
            </span>
            <div className="bosoq-progress-row">
              <strong>
                {labsCompleted} / {totalLabs}
              </strong>
              <span>Labs Completed</span>
            </div>
          </li>
          <li>
            <span className="stat-dot blue" aria-hidden="true">
              <Layers size={16} strokeWidth={1.9} />
            </span>
            <div className="bosoq-progress-row">
              <strong>{modulesCompleted}</strong>
              <span>Modules Completed</span>
            </div>
          </li>
          <li>
            <span className="stat-dot purple" aria-hidden="true">
              <Clock3 size={16} strokeWidth={1.9} />
            </span>
            <div className="bosoq-progress-row">
              <strong>{hoursLearned}</strong>
              <span>Hours Learned</span>
            </div>
          </li>
        </ul>
      </div>
    </section>
  );
}

