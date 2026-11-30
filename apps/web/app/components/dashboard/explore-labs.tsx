"use client";

import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { DashboardLabCard } from "./types";

export function ExploreLabs({ labs }: { labs: DashboardLabCard[] }) {
  return (
    <section className="bosoq-section-card" aria-label="Explore Labs">
      <div className="bosoq-section-head">
        <div>
          <h3>Explore Labs</h3>
          <p>Hands-on, interactive labs to build real robotics skills.</p>
        </div>
        <Link href="/catalog" className="bosoq-view-all">
          View All <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
      <div className="bosoq-labs-grid">
        {labs.map((lab) => (
          <Link key={lab.id} href={lab.href} className="bosoq-lab-card">
            <div className="bosoq-lab-thumb">
              <Image
                src={lab.image}
                alt={lab.alt}
                width={320}
                height={180}
                unoptimized
              />
            </div>
            <div className="bosoq-lab-meta">
              <strong>{lab.title}</strong>
              <span className={`bosoq-badge tone-${lab.badgeTone}`}>
                {lab.level}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

