"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { api, session, type Session, type User } from "../api";

export function SkyAuthPage({
  initialMode = "login",
}: {
  initialMode?: "login" | "signup";
}) {
  const router = useRouter();
  const query = useSearchParams();
  const cache = useQueryClient();
  const auth = useQuery({ queryKey: ["session"], queryFn: session });
  const mfaAvailable = auth.data?.mfa_available !== false;

  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const contentRef = useRef<HTMLDivElement>(null);
  const [cardHeight, setCardHeight] = useState<number | "auto">("auto");

  useEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setCardHeight(entry.contentRect.height);
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Login state
  const [slug, setSlug] = useState(query.get("slug") || "");
  const [loginName, setLoginName] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginOtp, setLoginOtp] = useState("");
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginToast, setLoginToast] = useState<{
    msg: string;
    isError: boolean;
  } | null>(null);

  // Signup / Activate state
  const [accessCode, setAccessCode] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [showSignupPass, setShowSignupPass] = useState(false);
  const [signupBusy, setSignupBusy] = useState(false);
  const [signupToast, setSignupToast] = useState<{
    msg: string;
    isError: boolean;
  } | null>(null);

  function switchMode(next: "login" | "signup") {
    setMode(next);
    setLoginToast(null);
    setSignupToast(null);
  }

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    if (!loginName.trim() || !loginPassword) {
      setLoginToast({
        msg: "Please enter your username and password.",
        isError: true,
      });
      return;
    }
    setLoginBusy(true);
    setLoginToast(null);
    try {
      const result = await api<Session & { user: User }>("session/", "POST", {
        slug: slug.trim(),
        name: loginName.trim(),
        password: loginPassword,
        ...(loginOtp && mfaAvailable ? { otp: loginOtp } : {}),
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
      setLoginToast({
        msg: (err as Error).message || "Invalid credentials.",
        isError: true,
      });
    } finally {
      setLoginBusy(false);
    }
  }

  async function handleSignup(e: FormEvent) {
    e.preventDefault();
    if (!accessCode.trim() || signupPassword.length < 8) {
      setSignupToast({
        msg: "Enter your access code and an 8+ character password.",
        isError: true,
      });
      return;
    }
    setSignupBusy(true);
    setSignupToast(null);
    try {
      await api("activate/", "POST", {
        code: accessCode.trim(),
        password: signupPassword,
      });
      setSignupToast({
        msg: "Account ready! You can now sign in with your institution slug and username.",
        isError: false,
      });
    } catch (err) {
      setSignupToast({
        msg: (err as Error).message || "Could not activate account.",
        isError: true,
      });
    } finally {
      setSignupBusy(false);
    }
  }

  return (
    <div className="sky-auth-page" id="content">
      {/* Sky Rings & Soft Volumetric Clouds */}
      <div className="sky-backdrop" aria-hidden="true">
        <svg
          className="sky-rings"
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
        >
          <circle
            cx="720"
            cy="770"
            r="380"
            fill="none"
            stroke="rgba(255,255,255,0.48)"
            strokeWidth="1.25"
          />
          <circle
            cx="720"
            cy="770"
            r="515"
            fill="none"
            stroke="rgba(255,255,255,0.58)"
            strokeWidth="1.25"
          />
          <circle
            cx="720"
            cy="770"
            r="655"
            fill="none"
            stroke="rgba(255,255,255,0.42)"
            strokeWidth="1.1"
          />
        </svg>

        <svg
          className="cloud-layer"
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMax slice"
        >
          <defs>
            <filter
              id="cloud-soft"
              x="-20%"
              y="-20%"
              width="140%"
              height="140%"
            >
              <feGaussianBlur stdDeviation="24" />
            </filter>
            <filter
              id="cloud-mid"
              x="-20%"
              y="-20%"
              width="140%"
              height="140%"
            >
              <feGaussianBlur stdDeviation="14" />
            </filter>
            <linearGradient id="cloud-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
              <stop offset="65%" stopColor="#f0f6fc" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#dbe9f7" stopOpacity="0.88" />
            </linearGradient>
            <linearGradient id="cloud-shadow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#d5e6f6" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#c3daf0" stopOpacity="0.65" />
            </linearGradient>
          </defs>

          <g filter="url(#cloud-soft)" opacity="0.85">
            <ellipse cx="140" cy="740" rx="260" ry="130" fill="#ffffff" />
            <ellipse cx="420" cy="800" rx="310" ry="150" fill="#f7fbff" />
            <ellipse cx="1050" cy="760" rx="330" ry="155" fill="#ffffff" />
            <ellipse cx="1350" cy="720" rx="260" ry="135" fill="#f9fcff" />
            <ellipse cx="720" cy="840" rx="420" ry="140" fill="#ffffff" />
          </g>

          <g filter="url(#cloud-mid)">
            <circle cx="80" cy="540" r="105" fill="url(#cloud-grad)" opacity="0.72" />
            <circle cx="195" cy="600" r="125" fill="url(#cloud-grad)" opacity="0.65" />
            <circle cx="40" cy="690" r="150" fill="url(#cloud-grad)" opacity="0.9" />
            <circle cx="240" cy="790" r="145" fill="url(#cloud-shadow)" opacity="0.55" />
            <circle cx="150" cy="830" r="165" fill="#ffffff" opacity="0.9" />
            <circle cx="380" cy="860" r="155" fill="#ffffff" opacity="0.94" />
          </g>

          <g filter="url(#cloud-mid)">
            <circle cx="1290" cy="595" r="95" fill="url(#cloud-grad)" opacity="0.62" />
            <circle cx="1140" cy="645" r="115" fill="url(#cloud-grad)" opacity="0.74" />
            <circle cx="1015" cy="710" r="100" fill="url(#cloud-grad)" opacity="0.72" />
            <circle cx="1320" cy="740" r="165" fill="#ffffff" opacity="0.9" />
            <circle cx="1185" cy="840" r="160" fill="url(#cloud-shadow)" opacity="0.45" />
            <circle cx="1295" cy="870" r="175" fill="#ffffff" opacity="0.96" />
            <circle cx="965" cy="855" r="145" fill="#ffffff" opacity="0.92" />
          </g>

          <g filter="url(#cloud-mid)">
            <circle cx="545" cy="790" r="95" fill="#ffffff" opacity="0.82" />
            <circle cx="670" cy="840" r="120" fill="#ffffff" opacity="0.9" />
            <circle cx="820" cy="825" r="115" fill="#ffffff" opacity="0.88" />
            <rect x="0" y="845" width="1440" height="80" fill="#ffffff" opacity="0.75" />
          </g>
        </svg>
      </div>

      <div className="sky-auth-shell">
        {/* Top Pill Switcher */}
        <div
          className="sky-mode-switch"
          data-mode={mode}
          role="tablist"
          aria-label="Authentication mode"
        >
          <div className="sky-mode-pill" aria-hidden="true" />
          <button
            type="button"
            className={`sky-mode-btn ${mode === "login" ? "is-active" : ""}`}
            role="tab"
            aria-selected={mode === "login"}
            onClick={() => switchMode("login")}
          >
            Sign in
          </button>
          <button
            type="button"
            className={`sky-mode-btn ${mode === "signup" ? "is-active" : ""}`}
            role="tab"
            aria-selected={mode === "signup"}
            onClick={() => switchMode("signup")}
          >
            Sign up
          </button>
        </div>

        {/* Main Glassmorphic Auth Card */}
        <main className="sky-auth-card">
          <motion.div
            className="sky-card-sizer"
            animate={{ height: cardHeight }}
            transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
          >
            <div ref={contentRef} className="sky-card-measure">
              <AnimatePresence mode="wait" initial={false}>
                {mode === "login" ? (
                  <motion.section
                    key="login"
                    className="sky-auth-view"
                    role="tabpanel"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  >
              <div className="sky-icon-badge" aria-hidden="true">
                <svg
                  width="23"
                  height="23"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M13.5 4.5h3a2.5 2.5 0 0 1 2.5 2.5v10a2.5 2.5 0 0 1-2.5 2.5h-3" />
                  <path d="M10.5 8.5 14 12l-3.5 3.5" />
                  <path d="M4.5 12H14" />
                </svg>
              </div>

              <h1 className="sky-card-title">Sign in with email</h1>
              <p className="sky-card-subtitle">
                Build robots, wire circuits, and bring your engineering teams
                together. For free
              </p>

              <form className="sky-auth-form" onSubmit={handleLogin} noValidate>
                <label className="sky-input-group" htmlFor="loginSlug">
                  <span className="sky-input-icon" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor">
                      <path d="M4 3.5A1.5 1.5 0 0 1 5.5 2h9A1.5 1.5 0 0 1 16 3.5v13a.75.75 0 0 1-.75.75h-10.5A.75.75 0 0 1 4 16.5v-13Zm3 2.25v1.5h2v-1.5H7Zm4 0v1.5h2v-1.5h-2Zm-4 3.5v1.5h2v-1.5H7Zm4 0v1.5h2v-1.5h-2Z" />
                    </svg>
                  </span>
                  <input
                    type="text"
                    id="loginSlug"
                    aria-label="Institution slug"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="Institution slug (optional)"
                    autoComplete="organization"
                  />
                </label>

                <label className="sky-input-group" htmlFor="loginName">
                  <span className="sky-input-icon" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor">
                      <path d="M2.5 5.75A2.25 2.25 0 0 1 4.75 3.5h10.5a2.25 2.25 0 0 1 2.25 2.25v8.5a2.25 2.25 0 0 1-2.25 2.25H4.75a2.25 2.25 0 0 1-2.25-2.25v-8.5Zm1.74-.75 5.76 4.32L15.76 5H4.24Zm11.76 1.54-5.48 4.11a.85.85 0 0 1-1.04 0L4 6.54v7.71c0 .41.34.75.75.75h10.5c.41 0 .75-.34.75-.75V6.54Z" />
                    </svg>
                  </span>
                  <input
                    type="text"
                    id="loginName"
                    aria-label="Username"
                    value={loginName}
                    onChange={(e) => setLoginName(e.target.value)}
                    placeholder="Username or email"
                    autoComplete="username"
                    required
                  />
                </label>

                <label className="sky-input-group" htmlFor="loginPassword">
                  <span className="sky-input-icon" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor">
                      <path
                        fillRule="evenodd"
                        d="M10 2.5a4 4 0 0 0-4 4V8H5a2 2 0 0 0-2 2v5.5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2h-1V6.5a4 4 0 0 0-4-4Zm2.25 5.5V6.5a2.25 2.25 0 1 0-4.5 0V8h4.5Z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </span>
                  <input
                    type={showLoginPass ? "text" : "password"}
                    id="loginPassword"
                    aria-label="Password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Password"
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    className="sky-toggle-pass"
                    aria-label={showLoginPass ? "Hide password" : "Show password"}
                    aria-pressed={showLoginPass}
                    onClick={() => setShowLoginPass((v) => !v)}
                  >
                    {showLoginPass ? (
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 5C7.2 5 3.13 7.6 1.4 11.7a.75.75 0 0 0 0 .6C3.13 16.4 7.2 19 12 19s8.87-2.6 10.6-6.7a.75.75 0 0 0 0-.6C20.87 7.6 16.8 5 12 5Zm0 10.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7Zm0-5.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z" />
                      </svg>
                    ) : (
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M3.28 2.22a.75.75 0 0 0-1.06 1.06l2.45 2.45A11.4 11.4 0 0 0 1.4 11.7a.75.75 0 0 0 0 .6C3.13 16.4 7.2 19 12 19c1.9 0 3.7-.42 5.27-1.18l3.45 3.46a.75.75 0 1 0 1.06-1.06L3.28 2.22ZM12 15.5a3.5 3.5 0 0 1-3.44-4.15l4.09 4.09c-.21.04-.43.06-.65.06Zm9.6-3.2a.75.75 0 0 0 0-.6C19.87 7.6 15.8 5 11.98 5c-1.45 0-2.84.24-4.12.69l2.06 2.06A3.5 3.5 0 0 1 15.5 12c0 .44-.08.87-.23 1.26l2.63 2.63a11.3 11.3 0 0 0 3.7-3.59Z" />
                      </svg>
                    )}
                  </button>
                </label>

                {mfaAvailable && (
                  <label className="sky-input-group" htmlFor="loginOtp">
                    <span className="sky-input-icon" aria-hidden="true">
                      <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M10 2a6 6 0 0 0-6 6v2.586l-.707.707A1 1 0 0 0 4 13h12a1 1 0 0 0 .707-1.707L16 10.586V8a6 6 0 0 0-6-6Z" />
                      </svg>
                    </span>
                    <input
                      type="text"
                      id="loginOtp"
                      aria-label="Authenticator code, if enabled"
                      inputMode="numeric"
                      maxLength={6}
                      value={loginOtp}
                      onChange={(e) => setLoginOtp(e.target.value)}
                      placeholder="Authenticator code (if enabled)"
                      autoComplete="one-time-code"
                    />
                  </label>
                )}

                <div className="sky-forgot-row">
                  <button
                    type="button"
                    className="sky-forgot-link"
                    onClick={() =>
                      setLoginToast({
                        msg: loginName
                          ? `Request a recovery code from your institution admin for ${loginName}.`
                          : "Enter your username above or use your institution recovery code.",
                        isError: !loginName,
                      })
                    }
                  >
                    Forgot password?
                  </button>
                </div>

                <button
                  type="submit"
                  className="sky-submit-btn"
                  disabled={loginBusy}
                >
                  {loginBusy ? "Signing in…" : "Get Started"}
                </button>
              </form>

              {loginToast && (
                <div
                  className={`sky-toast is-visible ${loginToast.isError ? "is-error" : ""}`}
                  role="status"
                  aria-live="polite"
                >
                  {loginToast.msg}
                </div>
              )}

              <div className="sky-divider" role="separator">
                <span className="sky-divider-dots" aria-hidden="true" />
                <span className="sky-divider-text">Or sign in with</span>
                <span className="sky-divider-dots" aria-hidden="true" />
              </div>

              <div className="sky-social-grid">
                <button
                  type="button"
                  className="sky-social-btn"
                  aria-label="Sign in with Google"
                  onClick={() =>
                    setLoginToast({
                      msg: "Use your institution credentials above to sign in.",
                      isError: false,
                    })
                  }
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#EA4335" d="M12 5.04c1.73 0 3.28.6 4.5 1.76l3.37-3.37C17.82 1.52 15.16.4 12 .4 7.31.4 3.26 3.09 1.29 7.01l3.94 3.06C6.16 7.21 8.84 5.04 12 5.04Z" />
                    <path fill="#4285F4" d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.46c-.28 1.5-1.12 2.77-2.39 3.62l3.87 3c2.26-2.08 3.58-5.15 3.58-8.81Z" />
                    <path fill="#FBBC05" d="M5.23 14.07a6.94 6.94 0 0 1 0-4.14L1.29 6.87A11.96 11.96 0 0 0 0 12c0 1.94.46 3.77 1.29 5.39l3.94-3.32Z" />
                    <path fill="#34A853" d="M12 23.6c3.24 0 5.96-1.07 7.94-2.91l-3.87-3c-1.07.72-2.45 1.15-4.07 1.15-3.16 0-5.84-2.13-6.77-5.01l-3.94 3.06C3.26 20.91 7.31 23.6 12 23.6Z" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="sky-social-btn"
                  aria-label="Sign in with Facebook"
                  onClick={() =>
                    setLoginToast({
                      msg: "Use your institution credentials above to sign in.",
                      isError: false,
                    })
                  }
                >
                  <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="12" cy="12" r="11" fill="#1877F2" />
                    <path fill="#FFFFFF" d="M15.12 15.16 15.6 12h-3.03V9.95c0-.87.42-1.71 1.78-1.71h1.38V5.55S14.48 5.34 13.3 5.34c-2.48 0-4.1 1.5-4.1 4.22V12H6.44v3.16H9.2v7.63a11.1 11.1 0 0 0 3.37 0v-7.63h2.55Z" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="sky-social-btn"
                  aria-label="Sign in with Apple"
                  onClick={() =>
                    setLoginToast({
                      msg: "Use your institution credentials above to sign in.",
                      isError: false,
                    })
                  }
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="#000000" aria-hidden="true">
                    <path d="M16.37 12.69c-.02-2.25 1.84-3.34 1.92-3.39-1.05-1.54-2.68-1.74-3.26-1.77-1.38-.14-2.71.82-3.41.82-.71 0-1.79-.8-2.95-.78-1.51.02-2.91.88-3.69 2.24-1.58 2.74-.4 6.79 1.13 9 .75 1.09 1.64 2.31 2.82 2.27 1.13-.04 1.56-.73 2.93-.73 1.36 0 1.76.73 2.95.71 1.22-.02 1.99-1.1 2.73-2.19.86-1.26 1.22-2.48 1.24-2.55-.03-.01-2.38-.91-2.41-3.53ZM14.13 6.08c.62-.76 1.05-1.81.93-2.86-.9.04-2 .6-2.64 1.35-.57.66-1.08 1.74-.94 2.76 1.01.08 2.03-.5 2.65-1.25Z" />
                  </svg>
                </button>
              </div>

              <p className="sky-switch-footer">
                Don&apos;t have an account?
                <button
                  type="button"
                  className="sky-switch-link"
                  onClick={() => switchMode("signup")}
                >
                  Sign up
                </button>
              </p>
            </motion.section>
          ) : (
            <motion.section
              key="signup"
              className="sky-auth-view"
              role="tabpanel"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="sky-icon-badge" aria-hidden="true">
                <svg
                  width="23"
                  height="23"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="3.5" />
                  <path d="M19 8v6" />
                  <path d="M16 11h6" />
                </svg>
              </div>

              <h1 className="sky-card-title">Create your account</h1>
              <p className="sky-card-subtitle">
                Enter your institution access code and choose a password to get
                started. For free
              </p>

              <form className="sky-auth-form" onSubmit={handleSignup} noValidate>
                <label className="sky-input-group" htmlFor="signupCode">
                  <span className="sky-input-icon" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor">
                      <path d="M10 9.5a3.75 3.75 0 1 0 0-7.5 3.75 3.75 0 0 0 0 7.5Zm-6.5 7.25a6.5 6.5 0 1 1 13 0 .75.75 0 0 1-.75.75H4.25a.75.75 0 0 1-.75-.75Z" />
                    </svg>
                  </span>
                  <input
                    type="text"
                    id="signupCode"
                    aria-label="Access code"
                    value={accessCode}
                    onChange={(e) => setAccessCode(e.target.value)}
                    placeholder="One-time access code"
                    autoComplete="one-time-code"
                    maxLength={64}
                    required
                  />
                </label>

                <label className="sky-input-group" htmlFor="signupPassword">
                  <span className="sky-input-icon" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor">
                      <path
                        fillRule="evenodd"
                        d="M10 2.5a4 4 0 0 0-4 4V8H5a2 2 0 0 0-2 2v5.5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2h-1V6.5a4 4 0 0 0-4-4Zm2.25 5.5V6.5a2.25 2.25 0 1 0-4.5 0V8h4.5Z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </span>
                  <input
                    type={showSignupPass ? "text" : "password"}
                    id="signupPassword"
                    aria-label="New password"
                    value={signupPassword}
                    onChange={(e) => setSignupPassword(e.target.value)}
                    placeholder="Create password (8+ chars)"
                    autoComplete="new-password"
                    minLength={8}
                    required
                  />
                  <button
                    type="button"
                    className="sky-toggle-pass"
                    aria-label={
                      showSignupPass ? "Hide password" : "Show password"
                    }
                    aria-pressed={showSignupPass}
                    onClick={() => setShowSignupPass((v) => !v)}
                  >
                    {showSignupPass ? (
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 5C7.2 5 3.13 7.6 1.4 11.7a.75.75 0 0 0 0 .6C3.13 16.4 7.2 19 12 19s8.87-2.6 10.6-6.7a.75.75 0 0 0 0-.6C20.87 7.6 16.8 5 12 5Zm0 10.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7Zm0-5.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z" />
                      </svg>
                    ) : (
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M3.28 2.22a.75.75 0 0 0-1.06 1.06l2.45 2.45A11.4 11.4 0 0 0 1.4 11.7a.75.75 0 0 0 0 .6C3.13 16.4 7.2 19 12 19c1.9 0 3.7-.42 5.27-1.18l3.45 3.46a.75.75 0 1 0 1.06-1.06L3.28 2.22ZM12 15.5a3.5 3.5 0 0 1-3.44-4.15l4.09 4.09c-.21.04-.43.06-.65.06Zm9.6-3.2a.75.75 0 0 0 0-.6C19.87 7.6 15.8 5 11.98 5c-1.45 0-2.84.24-4.12.69l2.06 2.06A3.5 3.5 0 0 1 15.5 12c0 .44-.08.87-.23 1.26l2.63 2.63a11.3 11.3 0 0 0 3.7-3.59Z" />
                      </svg>
                    )}
                  </button>
                </label>

                <p className="sky-terms-row">
                  By continuing, you agree to our{" "}
                  <Link href="/privacy">Terms</Link> &amp;{" "}
                  <Link href="/privacy">Privacy Policy</Link>.
                </p>

                <button
                  type="submit"
                  className="sky-submit-btn"
                  disabled={signupBusy}
                >
                  {signupBusy ? "Creating…" : "Create Account"}
                </button>
              </form>

              {signupToast && (
                <div
                  className={`sky-toast is-visible ${signupToast.isError ? "is-error" : ""}`}
                  role="status"
                  aria-live="polite"
                >
                  {signupToast.msg}
                </div>
              )}

              <div className="sky-divider" role="separator">
                <span className="sky-divider-dots" aria-hidden="true" />
                <span className="sky-divider-text">Or sign up with</span>
                <span className="sky-divider-dots" aria-hidden="true" />
              </div>

              <div className="sky-social-grid">
                <button
                  type="button"
                  className="sky-social-btn"
                  aria-label="Sign up with Google"
                  onClick={() =>
                    setSignupToast({
                      msg: "Use your institution access code above to activate.",
                      isError: false,
                    })
                  }
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#EA4335" d="M12 5.04c1.73 0 3.28.6 4.5 1.76l3.37-3.37C17.82 1.52 15.16.4 12 .4 7.31.4 3.26 3.09 1.29 7.01l3.94 3.06C6.16 7.21 8.84 5.04 12 5.04Z" />
                    <path fill="#4285F4" d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.46c-.28 1.5-1.12 2.77-2.39 3.62l3.87 3c2.26-2.08 3.58-5.15 3.58-8.81Z" />
                    <path fill="#FBBC05" d="M5.23 14.07a6.94 6.94 0 0 1 0-4.14L1.29 6.87A11.96 11.96 0 0 0 0 12c0 1.94.46 3.77 1.29 5.39l3.94-3.32Z" />
                    <path fill="#34A853" d="M12 23.6c3.24 0 5.96-1.07 7.94-2.91l-3.87-3c-1.07.72-2.45 1.15-4.07 1.15-3.16 0-5.84-2.13-6.77-5.01l-3.94 3.06C3.26 20.91 7.31 23.6 12 23.6Z" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="sky-social-btn"
                  aria-label="Sign up with Facebook"
                  onClick={() =>
                    setSignupToast({
                      msg: "Use your institution access code above to activate.",
                      isError: false,
                    })
                  }
                >
                  <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="12" cy="12" r="11" fill="#1877F2" />
                    <path fill="#FFFFFF" d="M15.12 15.16 15.6 12h-3.03V9.95c0-.87.42-1.71 1.78-1.71h1.38V5.55S14.48 5.34 13.3 5.34c-2.48 0-4.1 1.5-4.1 4.22V12H6.44v3.16H9.2v7.63a11.1 11.1 0 0 0 3.37 0v-7.63h2.55Z" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="sky-social-btn"
                  aria-label="Sign up with Apple"
                  onClick={() =>
                    setSignupToast({
                      msg: "Use your institution access code above to activate.",
                      isError: false,
                    })
                  }
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="#000000" aria-hidden="true">
                    <path d="M16.37 12.69c-.02-2.25 1.84-3.34 1.92-3.39-1.05-1.54-2.68-1.74-3.26-1.77-1.38-.14-2.71.82-3.41.82-.71 0-1.79-.8-2.95-.78-1.51.02-2.91.88-3.69 2.24-1.58 2.74-.4 6.79 1.13 9 .75 1.09 1.64 2.31 2.82 2.27 1.13-.04 1.56-.73 2.93-.73 1.36 0 1.76.73 2.95.71 1.22-.02 1.99-1.1 2.73-2.19.86-1.26 1.22-2.48 1.24-2.55-.03-.01-2.38-.91-2.41-3.53ZM14.13 6.08c.62-.76 1.05-1.81.93-2.86-.9.04-2 .6-2.64 1.35-.57.66-1.08 1.74-.94 2.76 1.01.08 2.03-.5 2.65-1.25Z" />
                  </svg>
                </button>
              </div>

              <p className="sky-switch-footer">
                Already have an account?
                <button
                  type="button"
                  className="sky-switch-link"
                  onClick={() => switchMode("login")}
                >
                  Sign in
                </button>
              </p>
            </motion.section>
          )}
              </AnimatePresence>
            </div>
          </motion.div>
        </main>
      </div>
    </div>
  );
}

