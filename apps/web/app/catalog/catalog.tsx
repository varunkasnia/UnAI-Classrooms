"use client";

import { useQuery } from "@tanstack/react-query";
import {
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  Clock3,
  FlaskConical,
  Route,
} from "lucide-react";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { api, session, type Catalog, type Chapter, type Course } from "../api";
import FolderFloat, { type FolderFloatItemObject } from "../components/FolderFloat";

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

interface PathFolderConfig {
  id: string;
  label: string;
  sublabel: string;
  gelClass: string;
  range: [number, number];
  folderColor: string;
  frontColor: string;
  paperColor: string;
  itemColor: string;
  itemTextColor: string;
  labelColor: string;
  fallbackItems: FolderFloatItemObject[];
}

const LEARNING_PATH_FOLDERS: PathFolderConfig[] = [
  {
    id: "beginner",
    label: "Beginner",
    sublabel: "Ch. 01–04 · Foundations",
    gelClass: "gel-dark-green",
    range: [1, 4],
    folderColor: "#073820",
    frontColor: "#11643b",
    paperColor: "#f5f5f5",
    itemColor: "#f5f5f5",
    itemTextColor: "#18181b",
    labelColor: "#ffffff",
    fallbackItems: [
      { label: "01 · SCARA Sorting Cell", value: "01" },
      { label: "02 · Kinematics & Drive", value: "02" },
      { label: "03 · Encoders & Sensors", value: "03" },
      { label: "04 · Actuators & Power", value: "04" },
    ],
  },
  {
    id: "intermediate",
    label: "Intermediate",
    sublabel: "Ch. 05–08 · Control",
    gelClass: "gel-dark-blue",
    range: [5, 8],
    folderColor: "#0c215c",
    frontColor: "#1a3f9e",
    paperColor: "#f5f5f5",
    itemColor: "#f5f5f5",
    itemTextColor: "#18181b",
    labelColor: "#ffffff",
    fallbackItems: [
      { label: "05 · Embedded Control", value: "05" },
      { label: "06 · Closed-Loop PID", value: "06" },
      { label: "07 · Perception & Lidar", value: "07" },
      { label: "08 · Inverse Kinematics", value: "08" },
    ],
  },
  {
    id: "advanced",
    label: "Advanced",
    sublabel: "Ch. 09–12 · Autonomy",
    gelClass: "gel-dark-red",
    range: [9, 12],
    folderColor: "#5c0d0d",
    frontColor: "#991b1b",
    paperColor: "#f5f5f5",
    itemColor: "#f5f5f5",
    itemTextColor: "#18181b",
    labelColor: "#ffffff",
    fallbackItems: [
      { label: "09 · SLAM & Mapping", value: "09" },
      { label: "10 · Path Planning", value: "10" },
      { label: "11 · Multi-Axis Arms", value: "11" },
      { label: "12 · Autonomous Flight", value: "12" },
    ],
  },
  {
    id: "physical-ai",
    label: "Physical AI",
    sublabel: "Ch. 13–15 · Embodied",
    gelClass: "gel-obsidian",
    range: [13, 15],
    folderColor: "#09090b",
    frontColor: "#27272a",
    paperColor: "#f5f5f5",
    itemColor: "#f5f5f5",
    itemTextColor: "#18181b",
    labelColor: "#ffffff",
    fallbackItems: [
      { label: "13 · Vision-Language Policies", value: "13" },
      { label: "14 · Sim-to-Real Transfer", value: "14" },
      { label: "15 · System Integration", value: "15" },
    ],
  },
];

function shortTitle(chapter: Chapter) {
  const num = String(chapter.number).padStart(2, "0");
  const clean = chapter.title.replace(/\s*&.*$/, "");
  const trimmed = clean.length > 22 ? clean.slice(0, 20).trimEnd() + "…" : clean;
  return `${num} · ${trimmed}`;
}

export function Catalog() {
  const preview = useLoggedInPreview();
  const { data: identity } = useQuery({
    queryKey: ["session"],
    queryFn: session,
  });
  const student = identity?.user?.role === "student";
  const course = useQuery({
    queryKey: [student ? "course" : "catalog"],
    queryFn: () => api<Course | Catalog>(student ? "course/" : "catalog/"),
  });

  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [selectedNote, setSelectedNote] = useState<string | null>(null);

  const chapters = course.data?.chapters ?? [];

  function handleSelectChapter(chapterPad: string, folderLabel: string) {
    setHighlightedId(chapterPad);
    setSelectedNote(`${folderLabel} · Chapter ${chapterPad}`);
    const el = document.getElementById(`chapter-${chapterPad}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    window.setTimeout(() => {
      setHighlightedId((prev) => (prev === chapterPad ? null : prev));
    }, 2400);
  }

  return (
    <div className="bui-dash">
      <nav className="bui-crumbs" aria-label="Breadcrumb">
        <Link
          href={preview ? "/?preview=logged-in" : "/"}
          className="bui-crumb-item bui-crumb-link"
        >
          <span className="bui-crumb-badge is-blue">B</span>
          <span>BOSOQ Lab</span>
        </Link>
        <ChevronRight size={13} className="bui-crumb-sep" aria-hidden="true" />
        <span className="bui-crumb-item is-current">
          <Route size={13} aria-hidden="true" />
          <span>Learning Paths</span>
        </span>
      </nav>

      <header className="bui-header-row">
        <div>
          <h1>Robotics Engineering</h1>
          <p className="bui-comm-sub">
            Fifteen sequential chapters, from robot architecture to system
            integration.
          </p>
        </div>

        {(!identity?.user || student) && (
          <Link
            className="bui-primary-btn"
            href={student || preview ? "/lab" : "/login?next=/lab"}
          >
            <FlaskConical size={15} aria-hidden="true" />
            <span>Open Chapter 01 Lab</span>
          </Link>
        )}
      </header>

      {/* Interactive Learning Path Folders (clean, no card background) */}
      <section
        className="bui-lp-stage"
        aria-label="Interactive learning path folders"
      >
        {selectedNote && (
          <div className="bui-lp-picked-bar">
            <div className="bui-lp-picked" role="status">
              <span>Selected: {selectedNote}</span>
              {selectedNote.includes("Chapter 01") && (
                <Link href={student || preview ? "/lab" : "/login?next=/lab"}>
                  Launch Lab →
                </Link>
              )}
            </div>
          </div>
        )}

        <div className="bui-lp-folders-grid">
          {LEARNING_PATH_FOLDERS.map((folder) => {
            const matched = chapters.filter(
              (ch) =>
                ch.number >= folder.range[0] && ch.number <= folder.range[1],
            );
            const folderItems: FolderFloatItemObject[] =
              matched.length > 0
                ? matched.map((ch) => ({
                    label: shortTitle(ch),
                    value: String(ch.number).padStart(2, "0"),
                  }))
                : folder.fallbackItems;

            return (
              <div key={folder.id} className="bui-lp-folder-slot">
                <FolderFloat
                  className={`bui-gel-folder ${folder.gelClass}`}
                  items={folderItems}
                  label={folder.label}
                  sublabel={folder.sublabel}
                  trigger="hover"
                  closeOnSelect
                  physics
                  drift={0.5}
                  onSelect={(val) => handleSelectChapter(val, folder.label)}
                  folderColor={folder.folderColor}
                  frontColor={folder.frontColor}
                  paperColor={folder.paperColor}
                  itemColor={folder.itemColor}
                  itemTextColor={folder.itemTextColor}
                  labelColor={folder.labelColor}
                  width={200}
                  height={148}
                  radius={14}
                  spread={180}
                  lift={26}
                  tilt={8}
                  flapAngle={34}
                  restAngle={16}
                  openDuration={520}
                  stagger={45}
                  bounce={0.3}
                />
              </div>
            );
          })}
        </div>
      </section>

      <div id="workshop" className="catalog-banner bui-lp-banner">
        <FlaskConical />
        <div>
          <strong>Chapter 01 workshop is available</strong>
          <p>
            The workshop models a planar arm, a conveyor, and digital signals in
            a sorting cell.
          </p>
        </div>
        {(!identity?.user || student) && (
          <Link
            className="button primary"
            href={student ? "/lab" : "/login?next=/lab"}
          >
            Open workshop
          </Link>
        )}
      </div>

      {course.isPending && <p role="status">Loading curriculum…</p>}
      {course.isError && (
        <p className="alert" role="alert">
          {course.error.message === "Not found."
            ? "Ask your instructor to assign Robotics Engineering to your batch."
            : course.error.message}
        </p>
      )}
      <div className="catalog-list">
        {chapters.map((chapter) => (
          <ChapterRow
            key={chapter.number}
            chapter={chapter}
            student={student}
            highlighted={
              highlightedId === String(chapter.number).padStart(2, "0")
            }
          />
        ))}
      </div>
    </div>
  );
}

function ChapterRow({
  chapter,
  student,
  highlighted,
}: {
  chapter: Chapter;
  student: boolean;
  highlighted: boolean;
}) {
  const id = String(chapter.number).padStart(2, "0");
  return (
    <article
      className={"panel catalogue-row" + (highlighted ? " is-highlighted" : "")}
      id={"chapter-" + id}
    >
      <div className="chapter-index">{id}</div>
      <div>
        <div
          className={
            "pill " +
            (chapter.complete || chapter.status === "active"
              ? "teal"
              : "neutral")
          }
        >
          {chapter.complete
            ? "Completed"
            : chapter.status === "active"
              ? "Available"
              : "Planned"}
        </div>
        <h2>{chapter.title}</h2>
        <p>{chapter.description}</p>
        {chapter.minutes && (
          <p className="inline-meta">
            <Clock3 size={15} /> {chapter.minutes} <BookOpen size={15} />{" "}
            Chapter and lab
          </p>
        )}
        <details>
          <summary>Objectives and workshop scope</summary>
          <ul>
            {chapter.objectives.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
          <p>
            <strong>Components</strong> {chapter.components.join(", ")}.
          </p>
          <p>
            <strong>Workshop</strong> {chapter.workshop}
          </p>
          <p>
            <strong>Acceptance</strong> {chapter.acceptance}
          </p>
          {chapter.status === "planned" && (
            <p>This chapter is planned for a future release.</p>
          )}
        </details>
      </div>
      {student && (
        <Link href={"/learn/" + chapter.number} className="button outline-btn">
          {chapter.status === "active" ? "Open chapter" : "Open preview"}{" "}
          <ArrowUpRight size={17} />
        </Link>
      )}
    </article>
  );
}
