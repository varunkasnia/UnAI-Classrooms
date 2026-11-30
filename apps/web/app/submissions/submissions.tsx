"use client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { api, session, type Attempt } from "../api";
import { Access } from "../components/access";
import { MutationForm } from "../components/mutation-form";

export function Submissions() {
  return (
    <Access roles={["teacher", "student"]}>
      <History />
    </Access>
  );
}
function History() {
  const params = useSearchParams();
  const [offset, setOffset] = useState(0);
  const { data: identity } = useQuery({
    queryKey: ["session"],
    queryFn: session,
  });
  const teacher = identity?.user?.role === "teacher";
  const query = useQuery({
    queryKey: ["experiments", offset],
    queryFn: () =>
      api<{ results: Attempt[]; next: number | null }>(
        "experiments/?offset=" + offset,
      ),
  });
  const attempt = params.get("attempt");
  return (
    <>
      <section className="welcome">
        <div className="eyebrow">
          <span /> ASSESSMENT
        </div>
        <h1>{teacher ? "Review lab submissions" : "Your submissions"}</h1>
        <p>
          Inspect the verified sorting results, rubric and teacher feedback.
        </p>
      </section>
      {attempt && <Evidence key={attempt} id={attempt} teacher={teacher} />}
      <section className="panel screen-section">
        <h2>Attempt history</h2>
        {query.isPending ? (
          <p role="status">Loading attempts…</p>
        ) : query.isError ? (
          <p className="alert" role="alert">
            {query.error.message}
          </p>
        ) : query.data.results.length ? (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  {teacher && <th>Student</th>}
                  <th>Submitted</th>
                  <th>Sorted</th>
                  <th>Score</th>
                  <th>Review</th>
                  <th>Evidence</th>
                </tr>
              </thead>
              <tbody>
                {query.data.results.map((row) => (
                  <tr key={row.id}>
                    {teacher && <td>{row.student}</td>}
                    <td>{new Date(row.created).toLocaleString()}</td>
                    <td>
                      {row.results.correct} / {row.results.goal}
                    </td>
                    <td>{row.reviewed_score ?? row.score} / 100</td>
                    <td>
                      {row.reviewed_score === null
                        ? "Awaiting review"
                        : "Reviewed"}
                    </td>
                    <td>
                      <Link href={"/submissions?attempt=" + row.id}>
                        Open attempt
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="empty">
            {teacher
              ? "No submissions from your assigned batches."
              : "No verified attempts yet. Submit a run from the workshop."}
          </p>
        )}
        <div className="actions">
          {offset > 0 && (
            <button
              className="button outline-btn"
              onClick={() => setOffset(Math.max(0, offset - 30))}
            >
              Previous page
            </button>
          )}
          {query.data?.next != null && (
            <button
              className="button outline-btn"
              onClick={() => setOffset(query.data!.next!)}
            >
              Next page
            </button>
          )}
          {!teacher && (
            <Link href="/lab" className="button primary">
              Open workshop
            </Link>
          )}
        </div>
      </section>
    </>
  );
}
function Evidence({ id, teacher }: { id: string; teacher: boolean }) {
  const cache = useQueryClient();
  const query = useQuery({
    queryKey: ["experiment", id],
    queryFn: () => api<Attempt>(`experiments/${id}/`),
  });
  if (query.isPending)
    return <p role="status">Loading verification evidence…</p>;
  if (query.isError)
    return (
      <p role="alert" className="alert">
        {query.error.message}
      </p>
    );
  const row = query.data;
  return (
    <section className="panel screen-section">
      <h2>Industrial sorting cell attempt</h2>
      <p className="inline-meta">
        {teacher ? row.student + " · " : ""}
        {row.engine} · Rubric {row.rubric} · {row.results.phase}
      </p>
      <p className="notice" role="status">
        Automated score {row.score}/100 · {row.results.correct} of{" "}
        {row.results.goal} correctly placed ·{" "}
        {row.results.verified_pass ? "Benchmark met" : "Benchmark pending"}
      </p>
      {row.results.fault && <p className="alert">{row.results.fault}</p>}
      {row.results.mean_cycle != null && (
        <p>Mean cycle time {row.results.mean_cycle.toFixed(3)} s.</p>
      )}
      {row.results.rubric && (
        <ul className="inline-meta">
          {Object.entries(row.results.rubric).map(([item, value]) => (
            <li key={item}>
              {item} {value}
            </li>
          ))}
        </ul>
      )}
      <details>
        <summary>Observations and reflection</summary>
        <p>{row.inputs?.observations || "No observations recorded."}</p>
        <p>{row.inputs?.reflection || "No reflection recorded."}</p>
      </details>
      {row.reviewed_score !== null && (
        <div className="notice">
          <strong>Teacher grade {row.reviewed_score}/100</strong>
          <p>{row.feedback}</p>
        </div>
      )}
      <a
        href={`/api/v1/experiments/${id}/report/`}
        className="button outline-btn lower-action"
      >
        Download lab report
      </a>
      {teacher && (
        <div className="screen-section">
          <h3>Record instructor grade and feedback</h3>
          <MutationForm
            endpoint={`experiments/${id}/`}
            label="Save instructor grade"
            onSuccess={async (d: Attempt) => {
              cache.setQueryData(["experiment", id], d);
              await cache.invalidateQueries({ queryKey: ["experiments"] });
            }}
          >
            <label>
              Grade out of 100
              <input
                name="score"
                type="number"
                min={0}
                max={100}
                defaultValue={row.reviewed_score ?? row.score}
                required
              />
            </label>
            <label>
              Feedback
              <textarea
                name="feedback"
                defaultValue={row.feedback || ""}
                maxLength={4000}
                required
              />
            </label>
            <label>
              Audit reason
              <input name="reason" maxLength={500} required />
            </label>
          </MutationForm>
        </div>
      )}
    </section>
  );
}
