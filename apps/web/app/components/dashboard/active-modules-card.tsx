"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { FilterDropdown } from "./filter-dropdown";
import type { ModuleItem } from "./types";

const TRACKS = ["BOSOQ Track", "Chapter 01", "Planned"] as const;

export function ActiveModulesCard({ modules }: { modules: ModuleItem[] }) {
  const [track, setTrack] = useState<(typeof TRACKS)[number]>("BOSOQ Track");
  const [page, setPage] = useState(0);

  const filtered =
    track === "BOSOQ Track"
      ? modules
      : modules.filter((m) => m.track === track);

  const pageSize = 4;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pageCount - 1);
  const visible = filtered.slice(
    safePage * pageSize,
    safePage * pageSize + pageSize,
  );

  return (
    <section className="bui-card bui-modules-card" aria-label="Active robotics modules">
      <div className="bui-card-head">
        <div>
          <span className="bui-card-label">Active modules</span>
          <strong className="bui-card-big">{filtered.length}</strong>
        </div>

        <FilterDropdown
          ariaLabel="Filter active modules by track"
          leadingIcon="sliders"
          value={track}
          defaultValue="BOSOQ Track"
          options={[...TRACKS]}
          onChange={(next) => {
            setTrack(next as (typeof TRACKS)[number]);
            setPage(0);
          }}
        />
      </div>

      <div className="bui-modules-grid">
        {visible.map((mod) => (
          <Link key={mod.id} href={mod.href} className="bui-module-subcard">
            <div className="bui-module-top">
              <div className="bui-module-thumb">
                <Image
                  src={mod.image}
                  alt={mod.name}
                  width={40}
                  height={40}
                  unoptimized
                />
              </div>
              <div className="bui-module-meta">
                <strong>{mod.name}</strong>
                <span>{mod.when}</span>
              </div>
            </div>
            <span className="bui-module-pill">{mod.tag}</span>
          </Link>
        ))}
      </div>

      <div className="bui-modules-pager">
        <button
          type="button"
          className="bui-pager-btn"
          disabled={safePage === 0}
          onClick={() => setPage((p) => Math.max(0, p - 1))}
        >
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Previous</span>
        </button>
        <button
          type="button"
          className="bui-pager-btn"
          disabled={safePage >= pageCount - 1}
          onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
        >
          <span>Next</span>
          <ArrowRight size={14} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}

