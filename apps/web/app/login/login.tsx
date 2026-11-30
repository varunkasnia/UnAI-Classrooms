"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { LogIn } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { api, session, type Session, type User } from "../api";
import { AuthShell } from "../components/auth-shell";

const schema = z.object({
  slug: z.string().max(50),
  name: z.string().min(1, "Enter your username.").max(60),
  password: z.string().min(1, "Enter your password.").max(128),
  otp: z.string(),
});

export function Login() {
  const router = useRouter(),
    query = useSearchParams(),
    cache = useQueryClient();
  const auth = useQuery({ queryKey: ["session"], queryFn: session });
  const mfaAvailable = auth.data?.mfa_available !== false;
  const [error, setError] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      slug: query.get("slug") || "",
      name: "",
      password: "",
      otp: "",
    },
  });

  const submit = handleSubmit(async ({ otp, ...data }) => {
    setError("");
    try {
      const result = await api<Session & { user: User }>("session/", "POST", {
        ...data,
        ...(otp && mfaAvailable ? { otp } : {}),
      });
      cache.clear();
      cache.setQueryData(["session"], result);
      const next = query.get("next");
      router.replace(
        result.user.role === "student"
          ? next === "/lab"
            ? "/lab"
            : "/catalog"
          : "/studio",
      );
    } catch (err) {
      setError((err as Error).message);
    }
  });

  return (
    <AuthShell mode="login">
      <div className="auth-head">
        <h1>Welcome back</h1>
        <p>Sign in with your institution slug and account credentials.</p>
      </div>

      <form className="auth-form" onSubmit={submit}>
        <label className="auth-field">
          <span>Institution slug</span>
          <input
            {...register("slug")}
            placeholder="e.g. northfield (blank for founders)"
            autoComplete="organization"
          />
        </label>

        <label className="auth-field">
          <span>Username</span>
          <input
            {...register("name")}
            placeholder="Enter your username"
            autoComplete="username"
            required
          />
          {errors.name?.message && (
            <small className="auth-field-error">{errors.name.message}</small>
          )}
        </label>

        <label className="auth-field">
          <span>Password</span>
          <input
            {...register("password")}
            type="password"
            placeholder="Enter your password"
            autoComplete="current-password"
            required
          />
          {errors.password?.message && (
            <small className="auth-field-error">
              {errors.password.message}
            </small>
          )}
        </label>

        {mfaAvailable && (
          <label className="auth-field">
            <span>Authenticator code, if enabled</span>
            <input
              {...register("otp")}
              inputMode="numeric"
              placeholder="6-digit code"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
            />
          </label>
        )}

        {error && (
          <div role="alert" className="auth-alert">
            {error}
          </div>
        )}

        <button type="submit" className="auth-submit" disabled={isSubmitting}>
          <LogIn size={16} aria-hidden="true" />
          <span>{isSubmitting ? "Signing in…" : "Sign in"}</span>
        </button>
      </form>
    </AuthShell>
  );
}
