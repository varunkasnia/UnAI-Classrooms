"use client";

import { ArrowRight, Check, ExternalLink, FlaskConical, Link2, MoreHorizontal } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { DashboardProjectRow } from "./types";

export function ProjectsCard({
  projects,
  viewAllHref,
}: {
  projects: DashboardProjectRow[];
  viewAllHref: string;
}) {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const containerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!openMenuId) return;
    function onOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpenMenuId(null);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpenMenuId(null);
    }
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, [openMenuId]);

  function copyLink(project: DashboardProjectRow) {
    if (typeof window === "undefined") return;
    const url = new URL(project.href, window.location.origin).toString();
    void navigator.clipboard?.writeText(url).catch(() => undefined);
    setCopiedId(project.id);
    window.setTimeout(() => {
      setCopiedId((cur) => (cur === project.id ? null : cur));
      setOpenMenuId(null);
    }, 900);
  }

  return (
    <section ref={containerRef} className="bosoq-side-card" aria-label="Your Projects">
      <div className="bosoq-section-head">
        <div>
          <h3>Your Projects</h3>
          <p>Recent builds and experiments.</p>
        </div>
        <Link href={viewAllHref} className="bosoq-view-all">
          View All <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
      <div className="bosoq-projects-list">
        {projects.map((project) => {
          const isOpen = openMenuId === project.id;
          return (
            <div key={project.id} className="bosoq-project-row">
              <Link href={project.href} className="bosoq-project-main">
                <div className="bosoq-project-thumb">
                  <Image
                    src={project.image}
                    alt={project.alt}
                    width={84}
                    height={54}
                    unoptimized
                  />
                </div>
                <div className="bosoq-project-copy">
                  <strong>{project.title}</strong>
                  <span>{project.subtitle}</span>
                </div>
              </Link>
              <div className="bosoq-project-menu-wrap">
                <button
                  type="button"
                  className="bosoq-project-more-btn"
                  aria-label={`Options for ${project.title}`}
                  aria-expanded={isOpen}
                  aria-haspopup="menu"
                  onClick={() => setOpenMenuId(isOpen ? null : project.id)}
                >
                  <MoreHorizontal size={16} />
                </button>
                {isOpen && (
                  <div className="bosoq-dropdown-menu" role="menu">
                    <Link
                      href={project.workshopHref}
                      role="menuitem"
                      onClick={() => setOpenMenuId(null)}
                    >
                      <FlaskConical size={14} /> Open in workshop
                    </Link>
                    <Link
                      href={project.href}
                      role="menuitem"
                      onClick={() => setOpenMenuId(null)}
                    >
                      <ExternalLink size={14} /> View details
                    </Link>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => copyLink(project)}
                    >
                      {copiedId === project.id ? (
                        <>
                          <Check size={14} /> Link copied
                        </>
                      ) : (
                        <>
                          <Link2 size={14} /> Copy link
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

