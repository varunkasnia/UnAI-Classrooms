"use client";
import { CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AuthShell } from "./auth-shell";
import { MutationForm } from "./mutation-form";

export function SignupForm() {
  const [done, setDone] = useState(false);

  return (
    <AuthShell mode="signup">
      <div className="auth-head">
        <h1>{done ? "Account ready" : "Create your account"}</h1>
        <p>
          {done
            ? "Your password has been saved. You can now sign in with your institution slug and username."
            : "Enter the one-time access code from your institution and choose a password."}
        </p>
      </div>

      {done ? (
        <div className="auth-done" role="status">
          <div className="auth-done-icon" aria-hidden="true">
            <CheckCircle2 size={22} />
          </div>
          <Link className="auth-submit" href="/login">
            Go to sign in
          </Link>
        </div>
      ) : (
        <div className="auth-mutation-wrap">
          <MutationForm
            endpoint="activate/"
            label="Set password"
            onSuccess={() => setDone(true)}
          >
            <label className="auth-field">
              <span>Access code</span>
              <input
                name="code"
                required
                maxLength={64}
                placeholder="Enter your one-time code"
                autoComplete="one-time-code"
              />
            </label>
            <label className="auth-field">
              <span>New password</span>
              <input
                name="password"
                type="password"
                minLength={8}
                maxLength={128}
                placeholder="Minimum 8 characters"
                autoComplete="new-password"
                required
              />
            </label>
          </MutationForm>
        </div>
      )}
    </AuthShell>
  );
}

