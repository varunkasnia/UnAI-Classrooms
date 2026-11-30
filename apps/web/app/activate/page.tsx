"use client";
import Link from "next/link";
import { useState } from "react";
import { MutationForm } from "../components/mutation-form";

export default function Page() {
  const [done, setDone] = useState(false);
  return (
    <section className="panel form-card">
      <div className="eyebrow">ACCOUNT ACCESS</div>
      <h1>Set up your password</h1>
      {done ? (
        <>
          <p role="status">
            Your password is ready. Sign in with your institution slug and
            username.
          </p>
          <Link className="button primary" href="/login">
            Go to sign in
          </Link>
        </>
      ) : (
        <>
          <p>
            Enter the one-time code provided by your institution. If a code has
            expired, request a new one from your teacher or dean.
          </p>
          <MutationForm
            endpoint="activate/"
            label="Set password"
            onSuccess={() => setDone(true)}
          >
            <label>
              Access code
              <input
                name="code"
                required
                maxLength={64}
                autoComplete="one-time-code"
              />
            </label>
            <label>
              New password
              <input
                name="password"
                type="password"
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
                required
              />
            </label>
          </MutationForm>
        </>
      )}
    </section>
  );
}
