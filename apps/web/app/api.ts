import type { Scene, Snapshot } from "@practicx/simulation";
import type { components, paths } from "./openapi";

type Schema = components["schemas"];
export type Role = Schema["RoleEnum"];
export type User = Omit<Schema["Identity"], "role"> & { role: Role };
export type Section = {
  title: string;
  body: string[];
  diagram?: "cell-flow.svg" | "frames.svg";
  formula?: string;
  example?: string;
  check?: string;
  answer?: string;
};
export type Chapter = Schema["ChapterPreview"] & {
  sections?: Section[];
  quiz?: { prompt: string; options: string[] }[];
  glossary?: Record<string, string>;
  read?: boolean;
  bookmark?: boolean;
  complete?: boolean;
  progress?: {
    read: boolean;
    bookmark: boolean;
    notes: string;
    resume: number;
  };
};
export type Course =
  paths["/api/v1/course/"]["get"]["responses"][200]["content"]["application/json"];
export type Catalog =
  paths["/api/v1/catalog/"]["get"]["responses"][200]["content"]["application/json"];
export type QuizResult = Schema["QuizResult"];
export type Org = {
  institution: string;
  departments: { id: string; name: string }[];
  cohorts: { id: string; name: string; department_id: string }[];
  people: {
    id: string;
    name: string;
    role: Role;
    handle: string;
    cohort: string | null;
    active: boolean;
  }[];
  teaching: { teacher_id: string; cohort_id: string }[];
  assigned: string[];
  license: { active: boolean; seats: number } | null;
};
export type Attempt = Omit<Schema["AttemptRow"], "results"> & {
  results: Pick<Snapshot, "correct" | "goal" | "phase" | "fault"> &
    Partial<Snapshot> & {
      mean_cycle?: number;
      verified_pass?: boolean;
      rubric?: Record<string, number>;
    };
  inputs?: {
    scene: Scene;
    seed: number;
    ticks: number;
    observations: string;
    reflection: string;
  };
};
export type Session = Omit<Schema["SessionResponse"], "user"> & {
  user: User | null;
};
let token = "";
export class ApiError extends Error {
  constructor(
    public status: number,
    public data: unknown,
  ) {
    super(errorText(data));
  }
}
function errorText(value: unknown): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map(errorText).join(" ");
  if (value && typeof value === "object") {
    if ("detail" in value) return errorText(value.detail);
    return Object.entries(value)
      .map(([key, item]) => `${key}: ${errorText(item)}`)
      .join(" ");
  }
  return "The request could not be completed.";
}
export async function session() {
  const response = await fetch("/api/v1/session/", { cache: "no-store" });
  if (!response.ok) throw new Error("The studio API is unavailable.");
  const responseData: Schema["SessionResponse"] = await response.json();
  const data: Session = {
    ...responseData,
    user: responseData.user?.role
      ? { ...responseData.user, role: responseData.user.role }
      : null,
  };
  token = data.csrf;
  return data;
}
export async function api<T>(
  path: string,
  method = "GET",
  data?: unknown,
): Promise<T> {
  const write = method !== "GET";
  if (write && !token) await session();
  const multipart = data instanceof FormData;
  const response = await fetch("/api/v1/" + path, {
    method,
    cache: "no-store",
    headers: {
      Accept: "application/json",
      ...(write ? { "X-CSRFToken": token } : {}),
      ...(data && !multipart ? { "Content-Type": "application/json" } : {}),
    },
    body: data ? (multipart ? data : JSON.stringify(data)) : undefined,
  });
  const parsed: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(response.status, parsed);
  if (
    parsed &&
    typeof parsed === "object" &&
    "csrf" in parsed &&
    typeof parsed.csrf === "string"
  )
    token = parsed.csrf;
  return parsed as T;
}
