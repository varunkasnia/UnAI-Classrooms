"use client";

import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  MoreVertical,
  Pencil,
  Search,
  Trash2,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { FilterDropdown } from "./filter-dropdown";
import type { ExperimentRow, RunStage, RunStatus } from "./types";

const STAGES: RunStage[] = ["Completed", "Processing", "Waiting"];
const STAGE_DOT: Record<RunStage, string> = {
  Completed: "is-green",
  Processing: "is-purple",
  Waiting: "is-amber",
};
const STATUS_CLASS: Record<RunStatus, string> = {
  Verified: "is-lime",
  "Fault caught": "is-rose",
  Calibrating: "is-amber",
  Submitted: "is-cyan",
};

export function ExperimentsTable({
  initialRows,
  externalStatusFilter,
}: {
  initialRows: ExperimentRow[];
  externalStatusFilter: string;
}) {
  const [rows, setRows] = useState<ExperimentRow[]>(initialRows);
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    initialRows.slice(1, 3).map((r) => r.id),
  );
  const [chapterFilter, setChapterFilter] = useState("All chapters");
  const [moduleFilter, setModuleFilter] = useState("All modules");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<"name" | "score" | "updated">("updated");
  const [sortAsc, setSortAsc] = useState(false);
  const [openStageId, setOpenStageId] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const effectiveStatus =
    externalStatusFilter !== "All" ? externalStatusFilter : statusFilter;

  const chapters = useMemo(
    () => ["All chapters", ...Array.from(new Set(rows.map((r) => r.chapter)))],
    [rows],
  );
  const modules = useMemo(
    () => ["All modules", ...Array.from(new Set(rows.map((r) => r.module)))],
    [rows],
  );
  const statuses = [
    "All statuses",
    "Verified",
    "Fault caught",
    "Calibrating",
    "Submitted",
  ];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const out = rows.filter((r) => {
      if (chapterFilter !== "All chapters" && r.chapter !== chapterFilter)
        return false;
      if (moduleFilter !== "All modules" && r.module !== moduleFilter)
        return false;
      if (effectiveStatus !== "All statuses" && r.status !== effectiveStatus)
        return false;
      if (
        q &&
        !r.name.toLowerCase().includes(q) &&
        !r.module.toLowerCase().includes(q) &&
        !r.status.toLowerCase().includes(q)
      )
        return false;
      return true;
    });
    return [...out].sort((a, b) => {
      const dir = sortAsc ? 1 : -1;
      if (sortBy === "name") return a.name.localeCompare(b.name) * dir;
      if (sortBy === "score") return (a.scoreNum - b.scoreNum) * dir;
      return a.updated.localeCompare(b.updated) * dir;
    });
  }, [rows, chapterFilter, moduleFilter, effectiveStatus, query, sortBy, sortAsc]);

  const pageSize = 8;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const visible = filtered.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize,
  );

  const allSelected =
    visible.length > 0 && visible.every((r) => selectedIds.includes(r.id));
  const someSelected =
    !allSelected && visible.some((r) => selectedIds.includes(r.id));

  function toggleAll() {
    if (allSelected) {
      setSelectedIds((prev) =>
        prev.filter((id) => !visible.some((r) => r.id === id)),
      );
    } else {
      setSelectedIds((prev) =>
        Array.from(new Set([...prev, ...visible.map((r) => r.id)])),
      );
    }
  }

  function toggleOne(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  function updateStage(id: string, stage: RunStage) {
    setRows((prev) =>
      prev.map((r) =>
        r.id === id
          ? {
              ...r,
              stage,
              status:
                stage === "Completed"
                  ? "Verified"
                  : stage === "Processing"
                    ? "Calibrating"
                    : "Submitted",
            }
          : r,
      ),
    );
    setOpenStageId(null);
  }

  function removeRow(id: string) {
    setRows((prev) => prev.filter((r) => r.id !== id));
    setSelectedIds((prev) => prev.filter((x) => x !== id));
  }

  function toggleSort(col: "name" | "score" | "updated") {
    if (sortBy === col) setSortAsc((a) => !a);
    else {
      setSortBy(col);
      setSortAsc(true);
    }
  }

  return (
    <section className="bui-table-card" aria-label="Recent lab runs and submissions">
      <div className="bui-table-toolbar">
        <div className="bui-table-count">
          <span>Total Results</span>
          <strong>{filtered.length} lab runs</strong>
        </div>

        <div className="bui-table-controls">
          <FilterDropdown
            ariaLabel="Filter by chapter"
            leadingIcon="sliders"
            value={chapterFilter}
            defaultValue="All chapters"
            options={chapters}
            onChange={(val) => {
              setChapterFilter(val);
              setPage(1);
            }}
          />

          <FilterDropdown
            ariaLabel="Filter by module"
            leadingIcon="sliders"
            value={moduleFilter}
            defaultValue="All modules"
            options={modules}
            onChange={(val) => {
              setModuleFilter(val);
              setPage(1);
            }}
          />

          <FilterDropdown
            ariaLabel="Filter by status"
            leadingIcon="sliders"
            value={statusFilter}
            defaultValue="All statuses"
            options={statuses}
            onChange={(val) => {
              setStatusFilter(val);
              setPage(1);
            }}
          />

          <label className="bui-table-search">
            <Search size={14} aria-hidden="true" />
            <input
              type="search"
              placeholder="Search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
            />
          </label>
        </div>
      </div>

      <div className="bui-table-scroll">
        <table className="bui-table">
          <thead>
            <tr>
              <th>
                <div className="bui-th-check">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={
                      allSelected ? true : someSelected ? "mixed" : false
                    }
                    aria-label="Select all runs"
                    className={`bui-chk ${allSelected ? "is-checked" : someSelected ? "is-mixed" : ""}`}
                    onClick={toggleAll}
                  />
                  <button
                    type="button"
                    className="bui-sort-btn"
                    onClick={() => toggleSort("name")}
                  >
                    Experiment ▾
                  </button>
                </div>
              </th>
              <th>Run stage</th>
              <th>Status</th>
              <th>
                <button
                  type="button"
                  className="bui-sort-btn"
                  onClick={() => toggleSort("updated")}
                >
                  Last updated ▾
                </button>
              </th>
              <th>
                <button
                  type="button"
                  className="bui-sort-btn"
                  onClick={() => toggleSort("score")}
                >
                  Score ▾
                </button>
              </th>
              <th className="is-right">Actions</th>
            </tr>
          </thead>

          <tbody>
            {visible.map((row) => {
              const checked = selectedIds.includes(row.id);
              return (
                <tr key={row.id} className={checked ? "is-selected" : ""}>
                  <td>
                    <div className="bui-cell-name">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={checked}
                        aria-label={`Select ${row.name}`}
                        className={`bui-chk ${checked ? "is-checked" : ""}`}
                        onClick={() => toggleOne(row.id)}
                      />
                      {row.image ? (
                        <Image
                          src={row.image}
                          alt={row.name}
                          width={30}
                          height={30}
                          className="bui-row-avatar-img"
                          unoptimized
                        />
                      ) : (
                        <span
                          className="bui-row-avatar"
                          style={{
                            background: row.avatarBg,
                            color: row.avatarFg,
                          }}
                        >
                          {row.initials}
                        </span>
                      )}
                      <Link href={row.href} className="bui-row-link">
                        {row.name}
                      </Link>
                    </div>
                  </td>

                  <td>
                    <div className="bui-stage-wrap">
                      <button
                        type="button"
                        className="bui-stage-pill"
                        onClick={() =>
                          setOpenStageId(openStageId === row.id ? null : row.id)
                        }
                      >
                        <i className={`bui-stage-dot ${STAGE_DOT[row.stage]}`} />
                        <span>{row.stage}</span>
                        <ChevronDown size={13} aria-hidden="true" />
                      </button>

                      {openStageId === row.id && (
                        <div className="bui-popover-menu bui-stage-menu" role="menu">
                          {STAGES.map((st) => (
                            <button
                              key={st}
                              type="button"
                              role="menuitem"
                              className={st === row.stage ? "is-selected" : ""}
                              onClick={() => updateStage(row.id, st)}
                            >
                              <i className={`bui-stage-dot ${STAGE_DOT[st]}`} />
                              {st}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </td>

                  <td>
                    <span className={`bui-status-pill ${STATUS_CLASS[row.status]}`}>
                      {row.status}
                    </span>
                  </td>

                  <td className="bui-cell-muted">{row.updated}</td>
                  <td className="bui-cell-strong">{row.score}</td>

                  <td>
                    <div className="bui-row-actions">
                      <button
                        type="button"
                        className="bui-icon-act"
                        aria-label={`Remove ${row.name}`}
                        onClick={() => removeRow(row.id)}
                      >
                        <Trash2 size={15} />
                      </button>
                      <Link
                        href="/lab"
                        className="bui-icon-act"
                        aria-label={`Open ${row.name} in workbench`}
                      >
                        <Pencil size={15} />
                      </Link>
                      <Link
                        href={row.href}
                        className="bui-icon-act"
                        aria-label={`Inspect ${row.name}`}
                      >
                        <MoreVertical size={15} />
                      </Link>
                    </div>
                  </td>
                </tr>
              );
            })}
            {visible.length === 0 && (
              <tr>
                <td colSpan={6} className="bui-empty-row">
                  No matching lab runs. Adjust your filters or search query.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="bui-table-footer">
        <button
          type="button"
          className="bui-foot-btn"
          disabled={safePage <= 1}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
        >
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Previous</span>
        </button>

        <div className="bui-page-nums">
          {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              className={n === safePage ? "bui-page-num is-active" : "bui-page-num"}
              onClick={() => setPage(n)}
            >
              {n}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="bui-foot-btn"
          disabled={safePage >= pageCount}
          onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
        >
          <span>Next</span>
          <ArrowRight size={14} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}

