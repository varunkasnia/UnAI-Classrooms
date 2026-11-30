"use client";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, BookOpen, Clock3, FlaskConical } from "lucide-react";
import Link from "next/link";
import { api, session, type Catalog, type Chapter, type Course } from "../api";

export function Catalog() {
  const { data: identity } = useQuery({
    queryKey: ["session"],
    queryFn: session,
  });
  const student = identity?.user?.role === "student";
  const course = useQuery({
    queryKey: [student ? "course" : "catalog"],
    queryFn: () => api<Course | Catalog>(student ? "course/" : "catalog/"),
  });
  return (
    <>
      <section className="welcome">
        <div className="eyebrow">
          <span /> CURRICULUM
        </div>
        <h1>Robotics Engineering</h1>
        <p>
          Fifteen sequential chapters, from robot architecture to system
          integration.
        </p>
      </section>
      <div id="workshop" className="catalog-banner">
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
        {course.data?.chapters.map((chapter) => (
          <ChapterRow
            key={chapter.number}
            chapter={chapter}
            student={student}
          />
        ))}
      </div>
    </>
  );
}

function ChapterRow({
  chapter,
  student,
}: {
  chapter: Chapter;
  student: boolean;
}) {
  const id = String(chapter.number).padStart(2, "0");
  return (
    <article className="panel catalogue-row" id={"chapter-" + id}>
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
