"use client";
import { useState, type FormEvent, type ReactNode } from "react";
import { api } from "../api";

export function MutationForm<T>({
  endpoint,
  method = "POST",
  children,
  transform = Object.fromEntries,
  onSuccess,
  label,
  hideStatus = false,
}: {
  endpoint: string;
  method?: string;
  children?: ReactNode;
  transform?: (data: FormData) => unknown;
  onSuccess?: (data: T) => void | Promise<unknown>;
  label: string;
  hideStatus?: boolean;
}) {
  const [status, setStatus] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setStatus("");
    setError("");
    try {
      const data = await api<T>(
        endpoint,
        method,
        transform(new FormData(event.currentTarget)),
      );
      await onSuccess?.(data);
      setStatus("Saved.");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="fields" onSubmit={submit}>
      {children}
      {error && (
        <p className="alert" role="alert">
          {error}
        </p>
      )}
      {status && !hideStatus && (
        <p className="notice" role="status">
          {status}
        </p>
      )}
      <div>
        <button className="button primary" disabled={busy}>
          {busy ? "Working…" : label}
        </button>
      </div>
    </form>
  );
}
