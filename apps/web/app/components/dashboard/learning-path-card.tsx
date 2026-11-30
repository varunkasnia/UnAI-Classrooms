"use client";

import { ArrowRight, Layers } from "lucide-react";
import Link from "next/link";

export function LearningPathCard({
  title,
  meta,
}: {
  title: string;
  meta: string;
}) {
  return (
    <section className="bosoq-side-card" aria-label="Learning Path">
      <h3>Learning Path</h3>
      <Link href="/catalog" className="bosoq-path-row">
        <span className="bosoq-path-icon" aria-hidden="true">
          <Layers size={21} strokeWidth={1.9} />
        </span>
        <div className="bosoq-path-copy">
          <strong>{title}</strong>
          <span>{meta}</span>
        </div>
        <span className="bosoq-path-arrow" aria-hidden="true">
          <ArrowRight size={17} />
        </span>
      </Link>
    </section>
  );
}

