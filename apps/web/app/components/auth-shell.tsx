import Link from "next/link";
import type { ReactNode } from "react";
import { BosoqLogo } from "./bosoq-logo";

export function AuthShell({
  mode,
  children,
}: {
  mode: "login" | "signup";
  children: ReactNode;
}) {
  return (
    <main className="auth-standalone" id="content">
      <div className="auth-box">
        <div className="auth-logo-wrap">
          <BosoqLogo height={26} />
        </div>

        <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
          <Link
            href="/login"
            role="tab"
            aria-selected={mode === "login"}
            className={mode === "login" ? "auth-tab active" : "auth-tab"}
          >
            Log in
          </Link>
          <Link
            href="/signup"
            role="tab"
            aria-selected={mode === "signup"}
            className={mode === "signup" ? "auth-tab active" : "auth-tab"}
          >
            Sign up
          </Link>
        </div>

        {children}
      </div>
    </main>
  );
}

