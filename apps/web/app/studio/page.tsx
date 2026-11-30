"use client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import {
  api,
  session,
  type Chapter,
  type Section,
  type Org,
  type Role,
} from "../api";
import { Access } from "../components/access";
import { MutationForm } from "../components/mutation-form";

type Secret = { code: string; slug: string; handle: string };
type Institution = { id: string; name: string; slug: string };
type License = {
  name: string;
  slug: string;
  seats: number;
  used: number;
  active: boolean;
  plan: string;
  renewal: string | null;
};
type Outcome = {
  cohort: string;
  enrolled: number;
  read: number;
  completed: number;
  mastery: number;
};
type ImportPreview = {
  id: string;
  rows: { name: string; handle: string }[];
  errors: { row: number; error: string }[];
};
type Author = {
  status: "published" | "draft" | "review";
  version: number;
  chapters: Chapter[];
};
type Audit = {
  id: string;
  action: string;
  created: string;
  target: string | null;
};

function Code({ value }: { value: Secret }) {
  return (
    <div className="notice">
      <strong>One-time access code</strong>
      <p>Share privately with the recipient. It expires in 48 hours.</p>
      <p>
        Institution <code>{value.slug}</code> · Username{" "}
        <code>{value.handle}</code>
      </p>
      <code className="code">{value.code}</code>
    </div>
  );
}
export default function Page() {
  return (
    <Access roles={["founder", "dean", "teacher"]}>
      <Studio />
    </Access>
  );
}
function Studio() {
  const { data } = useQuery({ queryKey: ["session"], queryFn: session });
  const user = data?.user;
  if (!user) return null;
  const founder = user.role === "founder";
  return (
    <>
      <section className="welcome">
        <div className="eyebrow">
          <span />{" "}
          {founder
            ? "PLATFORM ADMINISTRATION"
            : user.role === "dean"
              ? "INSTITUTION ADMINISTRATION"
              : "TEACHING WORKSPACE"}
        </div>
        <h1>{founder ? "Platform dashboard" : user.institution}</h1>
        <p>
          {founder
            ? "Manage institution licenses and the Robotics Engineering curriculum."
            : user.role === "dean"
              ? "Organize departments, batches and staff, and track learning outcomes."
              : "Manage assigned batches, prepare student access and review lab submissions."}
        </p>
      </section>
      <nav className="mini-nav" aria-label="Dashboard sections">
        {(founder
          ? [
              ["institutions", "Institutions"],
              ["author", "Course authoring"],
              ["demo-requests", "Demo requests"],
              ["audit", "Audit log"],
            ]
          : [
              ["organization", "Batches and people"],
              ["outcomes", "Cohort outcomes"],
              ...(user.role === "dean" ? [["audit", "Audit log"]] : []),
            ]
        ).map(([id, label]) => (
          <a key={id} className="button outline-btn" href={"#" + id}>
            {label}
          </a>
        ))}
        {user.role === "teacher" && (
          <Link className="button primary" href="/submissions">
            Review submissions
          </Link>
        )}
      </nav>
      {founder ? (
        <>
          <PlatformOverview />
          <Institutions />
          <Authoring />
        </>
      ) : (
        <>
          <Organization role={user.role} />
          <Outcomes />
        </>
      )}
      {(founder || user.role === "dean") && <AuditLog />}
    </>
  );
}
function Institutions() {
  const cache = useQueryClient();
  const query = useQuery({
    queryKey: ["institutions"],
    queryFn: () => api<{ results: Institution[] }>("institutions/"),
  });
  const [selected, setSelected] = useState(""),
    [secret, setSecret] = useState<Secret>();
  return (
    <section id="institutions" className="panel screen-section">
      <h2>Institutions</h2>
      <div className="split">
        <div className="panel form-panel">
          <h3>Create institution and invite dean</h3>
          <MutationForm
            endpoint="institutions/"
            label="Create institution"
            onSuccess={async (data: Secret) => {
              setSecret(data);
              await cache.invalidateQueries({ queryKey: ["institutions"] });
            }}
          >
            <label>
              Institution name
              <input name="name" maxLength={120} required />
            </label>
            <label>
              Institution slug
              <input name="slug" pattern="[a-z0-9-]+" maxLength={50} required />
            </label>
            <label>
              Seat limit
              <input
                type="number"
                name="seats"
                defaultValue={50}
                min={1}
                max={10000}
                required
              />
            </label>
            <label>
              Dean name
              <input name="dean" maxLength={100} required />
            </label>
            <label>
              Dean username
              <input
                name="handle"
                defaultValue="dean"
                maxLength={60}
                required
              />
            </label>
          </MutationForm>
          {secret && <Code value={secret} />}
        </div>
        <div className="panel form-panel">
          <h3>Institution licenses</h3>
          {query.isPending ? (
            <p role="status">Loading institutions…</p>
          ) : query.isError ? (
            <p className="alert">{query.error.message}</p>
          ) : query.data.results.length ? (
            <label className="field">
              Institution
              <select
                value={selected}
                onChange={(e) => setSelected(e.target.value)}
              >
                <option value="">Select institution</option>
                {query.data.results.map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.name}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <p className="empty">No institutions yet.</p>
          )}
          {selected && <LicenseEditor key={selected} id={selected} />}
        </div>
      </div>
    </section>
  );
}
function LicenseEditor({ id }: { id: string }) {
  const cache = useQueryClient();
  const query = useQuery({
    queryKey: ["license", id],
    queryFn: () => api<License>(`institutions/${id}/`),
  });
  if (query.isPending) return <p role="status">Loading license…</p>;
  if (query.isError) return <p className="alert">{query.error.message}</p>;
  const license = query.data;
  return (
    <>
      <p className="inline-meta">
        Seat usage {license.used} / {license.seats}
      </p>
      <MutationForm
        endpoint={`institutions/${id}/`}
        method="PATCH"
        label="Save license"
        transform={(d) => ({
          seats: d.get("seats"),
          plan: d.get("plan"),
          renewal: d.get("renewal") || null,
          active: d.has("active"),
        })}
        onSuccess={() => cache.invalidateQueries({ queryKey: ["license", id] })}
      >
        <label>
          Seat limit
          <input
            name="seats"
            type="number"
            defaultValue={license.seats}
            min={1}
            max={10000}
            required
          />
        </label>
        <label>
          Plan
          <input
            name="plan"
            defaultValue={license.plan}
            required
            maxLength={70}
          />
        </label>
        <label>
          Renewal date
          <input
            name="renewal"
            type="date"
            defaultValue={license.renewal || ""}
          />
        </label>
        <label>
          <span>
            <input
              type="checkbox"
              name="active"
              defaultChecked={license.active}
            />{" "}
            Active entitlement
          </span>
        </label>
      </MutationForm>
    </>
  );
}
function Organization({ role }: { role: Role }) {
  const cache = useQueryClient();
  const query = useQuery({
    queryKey: ["organization"],
    queryFn: () => api<Org>("organization/"),
  });
  const [filter, setFilter] = useState(""),
    [submittedFilter, setSubmittedFilter] = useState(""),
    [code, setCode] = useState<Secret>();
  const searched = useQuery({
    queryKey: ["organization", "search", submittedFilter],
    queryFn: () =>
      api<Org>("organization/?q=" + encodeURIComponent(submittedFilter)),
    enabled: !!submittedFilter,
  });
  const refresh = () => cache.invalidateQueries({ queryKey: ["organization"] });
  const issue = async (data: Secret) => {
    setCode(data);
    await refresh();
  };
  if (query.isPending) return <p role="status">Loading batches…</p>;
  if (query.isError) return <p className="alert">{query.error.message}</p>;
  const org = query.data,
    dean = role === "dean";
  const group = org.cohorts;
  const teachers = org.people.filter(
    (person) => person.role === "teacher" && person.active,
  );
  const people = submittedFilter ? searched.data?.people || [] : org.people;
  const cohortSelect = (
    <label>
      Batch
      <select aria-label="Batch" name="cohort" required defaultValue="">
        <option value="">Select batch</option>
        {group.map((row) => (
          <option key={row.id} value={row.id}>
            {row.name}
          </option>
        ))}
      </select>
    </label>
  );
  const modify = (action: string) => (data: FormData) => ({
    ...Object.fromEntries(data),
    action,
  });
  return (
    <section id="organization" className="panel screen-section">
      <h2>Batches and people</h2>
      {dean && (
        <div className="split">
          <div className="panel form-panel">
            <h3>Create department</h3>
            <MutationForm
              endpoint="organization/"
              label="Add department"
              transform={modify("department")}
              onSuccess={refresh}
            >
              <label>
                Department name
                <input name="name" required maxLength={100} />
              </label>
            </MutationForm>
          </div>
          <div className="panel form-panel">
            <h3>Create batch</h3>
            {org.departments.length ? (
              <MutationForm
                endpoint="organization/"
                label="Add batch"
                transform={modify("cohort")}
                onSuccess={refresh}
              >
                <label>
                  Batch name
                  <input name="name" required maxLength={100} />
                </label>
                <label>
                  Department
                  <select
                    aria-label="Department"
                    name="department"
                    required
                    defaultValue=""
                  >
                    <option value="">Select department</option>
                    {org.departments.map((row) => (
                      <option key={row.id} value={row.id}>
                        {row.name}
                      </option>
                    ))}
                  </select>
                </label>
              </MutationForm>
            ) : (
              <p className="empty">Add a department to create a batch.</p>
            )}
          </div>
          <div className="panel form-panel">
            <h3>Invite teacher</h3>
            <MutationForm
              endpoint="organization/"
              label="Create teacher invitation"
              transform={modify("teacher")}
              onSuccess={issue}
            >
              <label>
                Teacher name
                <input name="name" required maxLength={100} />
              </label>
              <label>
                Teacher username
                <input
                  name="handle"
                  pattern="[a-zA-Z0-9_-]+"
                  maxLength={60}
                  required
                />
              </label>
            </MutationForm>
          </div>
          <div className="panel form-panel">
            <h3>Assign teacher</h3>
            {group.length && teachers.length ? (
              <MutationForm
                endpoint="organization/"
                label="Assign teacher"
                transform={modify("assign_teacher")}
                onSuccess={refresh}
              >
                {cohortSelect}
                <label>
                  Teacher
                  <select
                    aria-label="Teacher"
                    name="teacher"
                    required
                    defaultValue=""
                  >
                    <option value="">Select teacher</option>
                    {teachers.map((row) => (
                      <option key={row.id} value={row.id}>
                        {row.name}
                      </option>
                    ))}
                  </select>
                </label>
              </MutationForm>
            ) : (
              <p className="empty">
                Create a batch and invite a teacher first.
              </p>
            )}
          </div>
        </div>
      )}
      <h3>Batch assignment matrix</h3>
      {group.length ? (
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Batch</th>
                <th>Department</th>
                {dean && <th>Teachers</th>}
                <th>Course</th>
              </tr>
            </thead>
            <tbody>
              {group.map((row) => (
                <tr key={row.id}>
                  <td>{row.name}</td>
                  <td>
                    {org.departments.find((d) => d.id === row.department_id)
                      ?.name || "—"}
                  </td>
                  {dean && (
                    <td>
                      {org.teaching
                        .filter((item) => item.cohort_id === row.id)
                        .map(
                          (item) =>
                            teachers.find((t) => t.id === item.teacher_id)
                              ?.name,
                        )
                        .filter(Boolean)
                        .join(", ") || "Unassigned"}
                    </td>
                  )}
                  <td>
                    {org.assigned.includes(row.id)
                      ? "Robotics Engineering"
                      : "Unassigned"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="empty">No batches assigned.</p>
      )}
      {group.length > 0 && (
        <div className="split screen-section">
          <div className="panel form-panel">
            <h3>Assign Robotics Engineering</h3>
            <MutationForm
              endpoint="organization/"
              label="Assign course"
              transform={modify("assign_course")}
              onSuccess={async () => {
                await refresh();
                await cache.invalidateQueries({ queryKey: ["outcomes"] });
              }}
            >
              {cohortSelect}
            </MutationForm>
          </div>
          <div className="panel form-panel">
            <RosterImport cohorts={group} />
          </div>
        </div>
      )}
      {dean && org.license && (
        <p className="inline-meta">
          Institution entitlement {org.license.active ? "active" : "inactive"} ·{" "}
          {org.license.seats} seats
        </p>
      )}
      <h3>Roster</h3>
      {dean && (
        <a
          className="text-link"
          href="/api/v1/organization/roster-export/"
          download
        >
          Export institution roster
        </a>
      )}
      <form
        className="actions"
        onSubmit={(e) => {
          e.preventDefault();
          setSubmittedFilter(filter.trim());
        }}
      >
        <input
          className="filter-input"
          aria-label="Search roster by name"
          placeholder="Search by name"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          style={{ width: "min(100%, 21rem)" }}
        />
        <button className="button outline-btn">Search</button>
      </form>
      {code && <Code value={code} />}
      {searched.isFetching ? (
        <p role="status">Searching…</p>
      ) : searched.isError ? (
        <p className="alert">{searched.error.message}</p>
      ) : people.length ? (
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Username</th>
                <th>Role</th>
                <th>Batch</th>
                <th>Access</th>
              </tr>
            </thead>
            <tbody>
              {people.map((person) => (
                <tr key={person.id}>
                  <td>{person.name}</td>
                  <td>{person.handle}</td>
                  <td>{person.role}</td>
                  <td>
                    {group.find((row) => row.id === person.cohort)?.name || "—"}
                  </td>
                  <td>
                    {person.active && person.role !== "dean" ? (
                      <details>
                        <summary>Manage access</summary>
                        <MutationForm
                          endpoint="organization/"
                          label="Issue recovery code"
                          hideStatus
                          transform={() => ({
                            action: "recover",
                            member: person.id,
                          })}
                          onSuccess={issue}
                        />
                        <MutationForm
                          endpoint="organization/"
                          label="Revoke unused codes"
                          transform={() => ({
                            action: "revoke_codes",
                            member: person.id,
                          })}
                          onSuccess={() => {
                            setCode(undefined);
                          }}
                        />
                        <MutationForm
                          endpoint="organization/"
                          label="Deactivate account"
                          transform={() => ({
                            action: "deactivate",
                            member: person.id,
                          })}
                          onSuccess={refresh}
                        >
                          <label>
                            <span>
                              <input type="checkbox" required /> Confirm
                              deactivation
                            </span>
                          </label>
                        </MutationForm>
                      </details>
                    ) : person.active ? (
                      "Active"
                    ) : (
                      "Inactive"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="empty">No matching people.</p>
      )}
    </section>
  );
}

function RosterImport({ cohorts }: { cohorts: Org["cohorts"] }) {
  const [preview, setPreview] = useState<ImportPreview>(),
    [codes, setCodes] = useState<Secret[]>([]),
    [count, setCount] = useState<number>();
  const cache = useQueryClient();
  return (
    <>
      <h3>Import students</h3>
      <a href="/api/v1/imports/template/" download className="text-link">
        Download CSV template
      </a>
      <MutationForm
        endpoint="imports/preview/"
        label="Validate file"
        transform={(d) => d}
        onSuccess={(d: ImportPreview) => {
          setPreview(d);
          setCodes([]);
          setCount(undefined);
        }}
      >
        <label>
          Batch
          <select aria-label="Batch" name="cohort" required defaultValue="">
            <option value="">Select batch</option>
            {cohorts.map((row) => (
              <option key={row.id} value={row.id}>
                {row.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          CSV or XLSX file
          <input type="file" name="file" required accept=".csv,.xlsx" />
        </label>
      </MutationForm>
      {preview && (
        <div>
          <p className="inline-meta">
            {preview.rows.length} valid rows · {preview.errors.length} errors
          </p>
          {preview.rows.length > 0 && (
            <details>
              <summary>Preview valid rows</summary>
              <ul>
                {preview.rows.map((row) => (
                  <li key={row.handle}>
                    {row.name} · {row.handle}
                  </li>
                ))}
              </ul>
            </details>
          )}
          {preview.errors.length > 0 && (
            <>
              <ul className="alert">
                {preview.errors.map((row) => (
                  <li key={row.row}>
                    Row {row.row} · {row.error}
                  </li>
                ))}
              </ul>
              <a
                className="text-link"
                download="import-errors.csv"
                href={
                  "data:text/csv;charset=utf-8," +
                  encodeURIComponent(
                    "row,error\n" +
                      preview.errors
                        .map(
                          (row) =>
                            row.row +
                            ',"' +
                            row.error.replaceAll('"', '""') +
                            '"',
                        )
                        .join("\n"),
                  )
                }
              >
                Download error report
              </a>
            </>
          )}
          {!preview.errors.length && count === undefined && (
            <MutationForm
              endpoint={`imports/${preview.id}/commit/`}
              label="Commit import"
              onSuccess={async (d: {
                count: number;
                slug: string;
                accounts: { handle: string; code: string }[];
              }) => {
                setCount(d.count);
                setCodes(d.accounts.map((row) => ({ ...row, slug: d.slug })));
                await cache.invalidateQueries({ queryKey: ["organization"] });
                await cache.invalidateQueries({ queryKey: ["outcomes"] });
              }}
            />
          )}
          {count !== undefined && (
            <p className="notice" role="status">
              {count} student accounts imported.
            </p>
          )}
          {codes.map((value) => (
            <Code key={value.handle} value={value} />
          ))}
        </div>
      )}
    </>
  );
}
function Outcomes() {
  const query = useQuery({
    queryKey: ["outcomes"],
    queryFn: () => api<{ results: Outcome[] }>("analytics/"),
  });
  return (
    <section id="outcomes" className="panel screen-section">
      <h2>Cohort outcomes</h2>
      <p className="inline-meta">
        Completion requires reading, a quiz attempt and five correct placements.
        Mastery uses the verified lab benchmark.
      </p>
      {query.isPending ? (
        <p role="status">Loading outcomes…</p>
      ) : query.isError ? (
        <p className="alert">{query.error.message}</p>
      ) : query.data.results.length ? (
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Cohort</th>
                <th>Enrolled</th>
                <th>Reading done</th>
                <th>Completed</th>
                <th>Mastery</th>
              </tr>
            </thead>
            <tbody>
              {query.data.results.map((row) => (
                <tr key={row.cohort}>
                  <td>{row.cohort}</td>
                  <td>{row.enrolled}</td>
                  <td>{row.read}</td>
                  <td>{row.completed}</td>
                  <td>{row.mastery}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <a
            className="button outline-btn lower-action"
            href="/api/v1/analytics/export/"
            download
          >
            Export outcome report
          </a>
        </div>
      ) : (
        <p className="empty">No cohort data yet.</p>
      )}
    </section>
  );
}
function AuditLog() {
  const query = useQuery({
    queryKey: ["audit"],
    queryFn: () => api<{ results: Audit[] }>("audit/"),
  });
  return (
    <section id="audit" className="panel screen-section">
      <h2>Audit log</h2>
      {query.isPending ? (
        <p role="status">Loading audit events…</p>
      ) : query.isError ? (
        <p className="alert">{query.error.message}</p>
      ) : query.data.results.length ? (
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Event</th>
                <th>Time</th>
                <th>Record</th>
              </tr>
            </thead>
            <tbody>
              {query.data.results.map((row) => (
                <tr key={row.id}>
                  <td>{row.action}</td>
                  <td>{new Date(row.created).toLocaleString()}</td>
                  <td className="code">{row.target || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="empty">No audited changes yet.</p>
      )}
    </section>
  );
}
function Authoring() {
  const cache = useQueryClient();
  const query = useQuery({
    queryKey: ["author"],
    queryFn: () => api<Author>("author/"),
  });
  const [number, setNumber] = useState(1);
  const [updating, setUpdating] = useState(false),
    [error, setError] = useState("");
  function update(value: Author) {
    cache.setQueryData(["author"], value);
    void cache.invalidateQueries({ queryKey: ["catalog"] });
    void cache.invalidateQueries({ queryKey: ["audit"] });
  }
  async function change(action: string) {
    setUpdating(true);
    setError("");
    try {
      update(await api<Author>("author/", "POST", { action }));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUpdating(false);
    }
  }
  const data = query.data,
    current = data?.chapters.find((ch) => ch.number === number);
  return (
    <section id="author" className="panel screen-section">
      <h2>Course authoring</h2>
      {query.isPending ? (
        <p role="status">Loading course version…</p>
      ) : query.isError ? (
        <p className="alert">{query.error.message}</p>
      ) : (
        data &&
        current && (
          <>
            <p className="inline-meta">
              Version {data.version} · {data.status}
            </p>
            <div className="actions">
              {data.status === "published" ? (
                <button
                  className="button primary"
                  disabled={updating}
                  onClick={() => void change("draft")}
                >
                  Create draft version
                </button>
              ) : data.status === "draft" ? (
                <button
                  className="button primary"
                  disabled={updating}
                  onClick={() => void change("review")}
                >
                  Send to review
                </button>
              ) : (
                <>
                  <button
                    className="button outline-btn"
                    disabled={updating}
                    onClick={() => void change("reopen")}
                  >
                    Return to draft
                  </button>
                  <button
                    className="button primary"
                    disabled={updating}
                    onClick={() => void change("publish")}
                  >
                    Publish version
                  </button>
                </>
              )}
            </div>
            {error && (
              <p className="alert" role="alert">
                {error}
              </p>
            )}
            <label className="field">
              Chapter
              <select
                value={number}
                onChange={(e) => setNumber(Number(e.target.value))}
              >
                {data.chapters.map((ch) => (
                  <option key={ch.number} value={ch.number}>
                    {ch.number}. {ch.title}
                  </option>
                ))}
              </select>
            </label>
            <details className="screen-section">
              <summary>Preview chapter · {current.status}</summary>
              <h3>{current.title}</h3>
              <p>{current.description}</p>
              <ul>
                {current.objectives.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
              <p>{current.workshop}</p>
              {current.sections?.map((section) => (
                <div key={section.title}>
                  <h3>{section.title}</h3>
                  {section.body.map((p) => (
                    <p key={p}>{p}</p>
                  ))}
                </div>
              ))}
            </details>
            {data.status === "draft" && (
              <MutationForm
                key={number}
                endpoint="author/"
                label="Save chapter draft"
                onSuccess={update}
                transform={(d) => ({
                  action: "save",
                  number,
                  title: d.get("title"),
                  description: d.get("description"),
                  workshop: d.get("workshop"),
                  acceptance: d.get("acceptance"),
                  objectives: String(d.get("objectives"))
                    .split("\n")
                    .map((x) => x.trim())
                    .filter(Boolean),
                })}
              >
                <label>
                  Title
                  <input
                    name="title"
                    maxLength={120}
                    defaultValue={current.title}
                    required
                  />
                </label>
                <label>
                  Description
                  <textarea
                    name="description"
                    defaultValue={current.description}
                    required
                  />
                </label>
                <label>
                  Objectives, one per line
                  <textarea
                    name="objectives"
                    defaultValue={current.objectives.join("\n")}
                    required
                  />
                </label>
                <label>
                  Workshop scope
                  <textarea
                    name="workshop"
                    defaultValue={current.workshop}
                    required
                  />
                </label>
                <label>
                  Acceptance criteria
                  <textarea
                    name="acceptance"
                    defaultValue={current.acceptance}
                    required
                  />
                </label>
              </MutationForm>
            )}
            {data.status === "draft" && !!current.sections?.length && (
              <SectionEditor
                key={data.version + ":" + number}
                number={number}
                sections={current.sections}
                update={update}
              />
            )}
          </>
        )
      )}
    </section>
  );
}

function SectionEditor({
  number,
  sections,
  update,
}: {
  number: number;
  sections: Section[];
  update: (data: Author) => void;
}) {
  const [blocks, setBlocks] = useState(() =>
    sections.map((value, index) => ({ id: index, value })),
  );
  function edit(index: number, patch: Partial<Section>) {
    setBlocks((current) =>
      current.map((item, i) =>
        i === index ? { ...item, value: { ...item.value, ...patch } } : item,
      ),
    );
  }
  function move(index: number, offset: number) {
    setBlocks((current) => {
      const next = current.slice();
      [next[index], next[index + offset]] = [next[index + offset], next[index]];
      return next;
    });
  }
  return (
    <section className="panel screen-section">
      <h3>Lesson sections</h3>
      <MutationForm
        endpoint="author/"
        label="Save lesson sections"
        onSuccess={update}
        transform={() => ({
          action: "save",
          number,
          sections: blocks.map(({ value }) => ({
            ...value,
            body: value.body.map((line) => line.trim()).filter(Boolean),
          })),
        })}
      >
        {blocks.map(({ id, value }, index) => (
          <details key={id} className="panel form-panel">
            <summary>
              {index + 1}. {value.title}
            </summary>
            <div className="actions">
              <button
                type="button"
                className="button outline-btn"
                disabled={index === 0}
                onClick={() => move(index, -1)}
              >
                Move earlier
              </button>
              <button
                type="button"
                className="button outline-btn"
                disabled={index === blocks.length - 1}
                onClick={() => move(index, 1)}
              >
                Move later
              </button>
            </div>
            <label>
              Section title
              <input
                value={value.title}
                onChange={(event) => edit(index, { title: event.target.value })}
                maxLength={150}
                required
              />
            </label>
            <label>
              Lesson text
              <textarea
                value={value.body.join("\n")}
                onChange={(event) =>
                  edit(index, { body: event.target.value.split("\n") })
                }
                required
              />
            </label>
          </details>
        ))}
      </MutationForm>
    </section>
  );
}

function PlatformOverview() {
  const query = useQuery({
    queryKey: ["platform-overview"],
    queryFn: () =>
      api<{
        institutions: number;
        entitlements: number;
        subscriptions: number;
        demos: {
          id: string;
          institution: string;
          email: string;
          message: string;
          created: string;
        }[];
      }>("platform/overview/"),
  });
  if (query.isPending) return <p role="status">Loading platform activity…</p>;
  if (query.isError)
    return (
      <p className="alert" role="alert">
        {query.error.message}
      </p>
    );
  const data = query.data;
  return (
    <section id="demo-requests" className="panel screen-section">
      <h2>Platform activity</h2>
      <div className="facts">
        <div>
          <strong>{data.institutions} institutions</strong>
        </div>
        <div>
          <strong>{data.entitlements} active entitlements</strong>
        </div>
        <div>
          <strong>{data.subscriptions} active subscriptions</strong>
        </div>
      </div>
      <h3>Demo requests</h3>
      {data.demos.length ? (
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Institution</th>
                <th>Contact</th>
                <th>Message</th>
                <th>Received</th>
              </tr>
            </thead>
            <tbody>
              {data.demos.map((row) => (
                <tr key={row.id}>
                  <td>{row.institution}</td>
                  <td>{row.email}</td>
                  <td>{row.message || "—"}</td>
                  <td>{new Date(row.created).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="empty">No demo requests yet.</p>
      )}
    </section>
  );
}
