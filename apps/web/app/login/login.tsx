"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { LogIn } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { api, session, type Session, type User } from "../api";
import { Button, Card } from "../components/ui";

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
    <Card className="form-card">
      <div className="eyebrow">ACCOUNT ACCESS</div>
      <h1>Sign in to PracticX</h1>
      <p>
        Use your institution slug and username. Platform founders leave the
        institution field blank.
      </p>
      <form className="fields" onSubmit={submit}>
        <label>
          Institution slug
          <input
            {...register("slug")}
            placeholder="e.g. northfield"
            autoComplete="organization"
          />
        </label>
        <label>
          Username
          <input {...register("name")} autoComplete="username" required />
          {errors.name?.message}
        </label>
        <label>
          Password
          <input
            {...register("password")}
            type="password"
            autoComplete="current-password"
            required
          />
          {errors.password?.message}
        </label>
        {mfaAvailable && (
          <label>
            Authenticator code, if enabled
            <input
              {...register("otp")}
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
            />
          </label>
        )}
        {error && (
          <div role="alert" className="error">
            {error}
          </div>
        )}
        <Button className="primary" disabled={isSubmitting}>
          <LogIn size={17} />
          {isSubmitting ? "Signing in…" : "Sign in"}
        </Button>
      </form>
      <div className="actions">
        <Link className="text-link" href="/activate">
          Use an activation or recovery code
        </Link>
      </div>
    </Card>
  );
}
