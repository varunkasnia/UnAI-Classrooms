"use client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import katex from "katex";
import { Bookmark, BookOpen, Check, FlaskConical } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { components } from "@practicx/simulation";
import { api, type Chapter, type QuizResult } from "../../api";
import { Access } from "../../components/access";
import { MutationForm } from "../../components/mutation-form";

export function Lesson({ number }: { number: number }) {
  return (
    <Access roles={["student"]}>
      <ChapterContent key={number} number={number} />
    </Access>
  );
}

function ChapterContent({ number }: { number: number }) {
  const cache = useQueryClient();
  const query = useQuery({
    queryKey: ["chapter", number],
    queryFn: () => api<Chapter>(`chapters/${number}/`),
  });
  const [status, setStatus] = useState(""),
    [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function update(data: Record<string, boolean | number | string>) {
    setBusy(true);
    setError("");
    setStatus("");
    try {
      const result = await api<Chapter>(`chapters/${number}/`, "PATCH", data);
      cache.setQueryData(["chapter", number], result);
      await cache.invalidateQueries({ queryKey: ["course"] });
      setStatus("Saved.");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (query.isPending) return <p role="status">Loading chapter…</p>;
  if (query.isError)
    return (
      <p className="alert" role="alert">
        {query.error.message} Check that Robotics Engineering has been assigned
        to your batch.
      </p>
    );
  const ch = query.data;
  return (
    <>
      <section className="welcome">
        <div className="eyebrow">
          <span /> CHAPTER {String(number).padStart(2, "0")}
        </div>
        <h1>{ch.title}</h1>
        <p>{ch.description}</p>
      </section>
      {ch.status === "planned" ? (
        <section className="panel screen-section prose">
          <span className="pill neutral">Planned</span>
          <h2>Learning objectives</h2>
          <ul>
            {ch.objectives.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
          <h3>Proposed workshop</h3>
          <p>{ch.workshop}</p>
          <h3>Components</h3>
          <p>{ch.components.join(", ")}</p>
          <h3>Acceptance criteria</h3>
          <p>{ch.acceptance}</p>
          <p>
            Workshop access opens when this chapter is implemented and
            published.
          </p>
        </section>
      ) : (
        <div className="learning-grid">
          <article className="prose">
            <p className="inline-meta">
              <BookOpen size={16} /> {ch.minutes} · Lesson and commissioning
            </p>
            <div className="actions">
              <button
                className="button outline-btn"
                disabled={busy}
                onClick={() =>
                  void update({ bookmark: !ch.progress?.bookmark })
                }
              >
                <Bookmark
                  size={16}
                  fill={ch.progress?.bookmark ? "currentColor" : "none"}
                />
                {ch.progress?.bookmark ? "Bookmarked" : "Bookmark"}
              </button>
              {ch.progress?.resume ? (
                <a
                  className="button outline-btn"
                  href={"#section-" + (ch.progress.resume - 1)}
                >
                  Resume reading
                </a>
              ) : null}
              <Link className="button primary" href="/lab">
                <FlaskConical size={17} /> Open workshop
              </Link>
            </div>
            <h2>Learning objectives</h2>
            <p>
              <strong>Prerequisites</strong> {ch.prerequisites}
            </p>
            <ul>
              {ch.objectives.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
            {ch.sections?.map((section, i) => (
              <section
                id={"section-" + i}
                className="lesson-section"
                key={section.title}
              >
                <h2>{section.title}</h2>
                {section.body.map((p) => (
                  <p key={p}>{p}</p>
                ))}
                {(section.diagram === "cell-flow.svg" ||
                  (section.title === "A sorting cell on the factory floor" &&
                    !section.diagram)) && (
                  <figure>
                    <Image
                      src="/art/cell-flow.svg"
                      alt="Photoelectric trigger enters the controller, the drive actuates the arm, and the encoder closes the feedback path."
                      width={700}
                      height={246}
                      unoptimized
                    />
                    <figcaption>
                      Command and feedback signals in the sorting cell.
                    </figcaption>
                  </figure>
                )}
                {section.diagram === "frames.svg" && (
                  <figure>
                    <Image
                      src="/art/frames.svg"
                      alt="Two links with first angle measured from the X axis and second relative to the first link."
                      width={700}
                      height={248}
                      unoptimized
                    />
                    <figcaption>
                      Joint angles and Cartesian coordinates share the base
                      reference frame.
                    </figcaption>
                  </figure>
                )}
                {section.formula && (
                  <div
                    className="formula"
                    dangerouslySetInnerHTML={{
                      __html: katex.renderToString(section.formula, {
                        throwOnError: false,
                        displayMode: true,
                        trust: false,
                      }),
                    }}
                  />
                )}
                {section.example && (
                  <div className="worked">
                    <strong>Worked example</strong>
                    <p>{section.example}</p>
                  </div>
                )}
                {section.check && (
                  <details className="knowledge">
                    <summary>Knowledge check</summary>
                    <p>{section.check}</p>
                    <details>
                      <summary>Show explanation</summary>
                      <p>{section.answer}</p>
                    </details>
                  </details>
                )}
                <button
                  className="button outline-btn"
                  disabled={busy}
                  onClick={() => void update({ resume: i + 1 })}
                >
                  Save reading position
                </button>
              </section>
            ))}
            <section id="components" className="lesson-section">
              <h2>Component explorer</h2>
              <div className="split">
                {Object.entries(components).map(([key, part]) => (
                  <details className="panel form-panel" key={key}>
                    <summary>{part.name}</summary>
                    <Image
                      src={"/art/" + key + ".svg"}
                      width={76}
                      height={76}
                      alt=""
                      unoptimized
                    />
                    <p>{part.detail}</p>
                    <p>{part.ports.map((port) => port[0]).join(", ")}</p>
                  </details>
                ))}
              </div>
            </section>
            <section className="lesson-section">
              <h2>Observation table</h2>
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Part</th>
                      <th>Class / bin</th>
                      <th>Detection</th>
                      <th>Release</th>
                      <th>Fault</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>1–5</td>
                      <td>A or B</td>
                      <td>Seconds</td>
                      <td>Seconds</td>
                      <td>Record from log</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p>
                Use the table as a template for your lab observations. Explain
                whether sensor timing or arm motion was the limiting factor.
              </p>
            </section>
            <section className="panel form-panel lesson-section" id="notes">
              <h2>Private notebook</h2>
              <MutationForm
                method="PATCH"
                endpoint={`chapters/${number}/`}
                label="Save notes"
                onSuccess={(data: Chapter) => {
                  cache.setQueryData(["chapter", number], data);
                }}
              >
                <label>
                  Notes
                  <textarea
                    name="notes"
                    maxLength={8000}
                    defaultValue={ch.progress?.notes}
                  />
                </label>
              </MutationForm>
            </section>
            <div className="actions">
              <button
                className="button primary"
                disabled={busy || ch.progress?.read}
                onClick={() => void update({ read: true })}
              >
                <Check size={16} />
                {ch.progress?.read
                  ? "Reading complete"
                  : "Mark reading complete"}
              </button>
            </div>
            {status && (
              <p role="status" className="notice">
                {status}
              </p>
            )}
            {error && (
              <p role="alert" className="alert">
                {error}
              </p>
            )}
            {ch.quiz && <Quiz chapter={ch} />}
            {ch.glossary && (
              <section>
                <h2>Glossary</h2>
                {Object.entries(ch.glossary).map(([term, definition]) => (
                  <p key={term}>
                    <strong>{term}.</strong> {definition}
                  </p>
                ))}
              </section>
            )}
            {ch.references && (
              <section>
                <h2>References</h2>
                {ch.references.map((x) => (
                  <p key={x}>{x}</p>
                ))}
              </section>
            )}
          </article>
          <nav aria-label="Chapter contents" className="learning-toc panel">
            <h2>On this page</h2>
            {ch.sections?.map((s, i) => (
              <a href={"#section-" + i} key={s.title}>
                {s.title}
              </a>
            ))}
            <a href="#components">Component explorer</a>
            <a href="#notes">Notebook</a>
            <a href="#quiz">Final quiz</a>
          </nav>
        </div>
      )}
      <nav aria-label="Chapter navigation" className="actions">
        <Link
          className="button outline-btn"
          href={number > 1 ? "/learn/" + (number - 1) : "/catalog"}
        >
          {number > 1 ? "Previous chapter" : "Course catalogue"}
        </Link>
        {number < 15 && (
          <Link className="button outline-btn" href={"/learn/" + (number + 1)}>
            Next chapter
          </Link>
        )}
      </nav>
    </>
  );
}
function Quiz({ chapter }: { chapter: Chapter }) {
  const [result, setResult] = useState<QuizResult>(),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const cache = useQueryClient();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const data = new FormData(event.currentTarget);
    try {
      setResult(
        await api<QuizResult>(`chapters/${chapter.number}/quiz/`, "POST", {
          answers: chapter.quiz?.map((_, i) => Number(data.get("q" + i))),
        }),
      );
      await cache.invalidateQueries({ queryKey: ["course"] });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form id="quiz" className="panel quiz-card" onSubmit={submit}>
      <h2>Final quiz</h2>
      {chapter.quiz?.map((q, i) => (
        <fieldset key={q.prompt}>
          <legend>{q.prompt}</legend>
          {q.options.map((option, n) => (
            <label key={option}>
              <input type="radio" name={"q" + i} value={n} required />
              {option}
            </label>
          ))}
          {result && (
            <p className={result.result[i].correct ? "notice" : "alert"}>
              {result.result[i].correct ? "Correct." : "Review this answer."}{" "}
              {result.result[i].explanation}
            </p>
          )}
        </fieldset>
      ))}
      <button className="button primary" disabled={busy}>
        {busy ? "Checking…" : "Submit quiz"}
      </button>
      {result && (
        <p role="status" className="notice">
          {result.correct} of {result.total} correct.
        </p>
      )}
      {error && (
        <p className="alert" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
