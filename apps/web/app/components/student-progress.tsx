"use client";

import { useQuery } from "@tanstack/react-query";
import { Bookmark, FlaskConical, GraduationCap } from "lucide-react";
import Link from "next/link";
import { api, session, type Attempt, type Course } from "../api";

export function StudentProgress() {
  const identity = useQuery({ queryKey: ["session"], queryFn: session });
  const student = identity.data?.user?.role === "student";
  const course = useQuery({
    queryKey: ["course"],
    queryFn: () => api<Course>("course/"),
    enabled: student,
  });
  const attempts = useQuery({
    queryKey: ["experiments", 0],
    queryFn: () =>
      api<{ results: Attempt[]; next: number | null }>("experiments/?offset=0"),
    enabled: student,
  });
  if (!student) return null;
  const entry = course.data?.chapters.find((chapter) => chapter.number === 1);
  const latest = attempts.data?.results[0];
  return (
    <section className="section-block">
      <div className="section-heading">
        <div>
          <div className="eyebrow">YOUR WORK</div>
          <h2>Continue learning</h2>
        </div>
      </div>
      {course.isPending ? (
        <p role="status">Loading your progress…</p>
      ) : course.isError ? (
        <p className="empty">
          The course will appear after it is assigned to your batch.
        </p>
      ) : (
        <div className="panel tour">
          <div>
            <GraduationCap />
            <h3>
              {entry?.complete
                ? "Chapter 01 complete"
                : "Chapter 01 in progress"}
            </h3>
            <p>
              {entry?.read
                ? "Reading recorded."
                : "Work through the lesson and complete the knowledge checks."}
            </p>
            <Link className="text-link" href="/learn/1">
              Go to chapter
            </Link>
          </div>
          <div>
            <Bookmark />
            <h3>Notebook and bookmarks</h3>
            <p>
              {entry?.bookmark
                ? "Chapter 01 is bookmarked."
                : "Save a bookmark within Chapter 01 to find it again."}
            </p>
            <Link className="text-link" href="/learn/1#notes">
              Open notebook
            </Link>
          </div>
          <div>
            <FlaskConical />
            <h3>Verified lab evidence</h3>
            <p>
              {latest
                ? latest.results.correct +
                  " of " +
                  latest.results.goal +
                  " correctly deposited in your latest run."
                : attempts.isPending
                  ? "Loading evidence…"
                  : "Your verified runs appear after submission."}
            </p>
            <Link
              className="text-link"
              href={latest ? "/submissions?attempt=" + latest.id : "/lab"}
            >
              {latest ? "Open latest attempt" : "Open workshop"}
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
