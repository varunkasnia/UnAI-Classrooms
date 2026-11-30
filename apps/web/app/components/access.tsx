"use client";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import type { ReactNode } from "react";
import { api, session, type Role } from "../api";

export function Access({
  roles,
  children,
}: {
  roles: Role[];
  children: ReactNode;
}) {
  const identity = useQuery({ queryKey: ["session"], queryFn: session });
  const user = identity.data?.user;
  const mfa = useQuery({
    queryKey: ["mfa", user?.id],
    queryFn: () => api<{ required: boolean; verified: boolean }>("mfa/"),
    enabled: !!user && user.role !== "student",
  });
  if (identity.isPending || mfa.fetchStatus === "fetching")
    return (
      <p className="spinner" role="status">
        Opening workspace…
      </p>
    );
  if (identity.isError)
    return (
      <p className="alert" role="alert">
        {identity.error.message}
      </p>
    );
  if (!user)
    return (
      <div className="panel form-card">
        <h1>Sign in required</h1>
        <p>Use the account provided by your institution.</p>
        <Link href="/login" className="button primary">
          Sign in
        </Link>
      </div>
    );
  if (!roles.includes(user.role))
    return (
      <div className="panel form-card">
        <h1>Workspace unavailable</h1>
        <p>Your account does not have access to this workspace.</p>
        <Link href="/" className="button outline-btn">
          Return to overview
        </Link>
      </div>
    );
  if (mfa.data?.required && !mfa.data.verified)
    return (
      <div className="panel form-card">
        <h1>Verify your account</h1>
        <p>Set up multi-factor authentication to enter the staff workspace.</p>
        <Link href="/settings" className="button primary">
          Set up MFA
        </Link>
      </div>
    );
  return children;
}
