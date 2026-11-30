"use client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api, session } from "../api";
import { MutationForm } from "../components/mutation-form";

export default function Page() {
  const auth = useQuery({ queryKey: ["session"], queryFn: session });
  const user = auth.data?.user;
  const cache = useQueryClient();
  const [uri, setUri] = useState("");
  if (auth.isPending) return <p role="status">Loading profile…</p>;
  if (auth.isError || !user)
    return <p className="alert">Sign in to view your profile.</p>;
  return (
    <>
      <section className="welcome">
        <div className="eyebrow">SETTINGS</div>
        <h1>Your account</h1>
        <p>
          {user.name} · {user.institution || "Platform"}
        </p>
      </section>
      <section className="panel screen-section">
        <h2>Profile and preferences</h2>
        <MutationForm
          endpoint="profile/"
          method="PATCH"
          label="Save profile"
          transform={(d) => ({
            name: d.get("name"),
            notifications: d.has("notifications"),
            reduced_effects: d.has("reduced_effects"),
          })}
          onSuccess={() => cache.invalidateQueries({ queryKey: ["session"] })}
        >
          <label>
            Display name
            <input
              name="name"
              defaultValue={user.name}
              maxLength={100}
              required
            />
          </label>
          <label>
            <span>
              <input
                name="notifications"
                type="checkbox"
                defaultChecked={user.preferences.notifications}
              />{" "}
              Store notification opt-in
            </span>
          </label>
          <label>
            <span>
              <input
                name="reduced_effects"
                type="checkbox"
                defaultChecked={user.preferences.reduced_effects}
              />{" "}
              Reduce lab rendering effects
            </span>
          </label>
        </MutationForm>
      </section>
      <section className="panel screen-section">
        <h2>Account data</h2>
        <p>
          Download your profile and, for student accounts, your personal course
          activity.
        </p>
        <a
          className="button outline-btn lower-action"
          href="/api/v1/profile/export/"
          download
        >
          Download my data
        </a>
      </section>
      <section className="panel screen-section">
        <h2>Change password</h2>
        <MutationForm endpoint="profile/password/" label="Change password">
          <label>
            Current password
            <input
              name="current"
              type="password"
              required
              autoComplete="current-password"
            />
          </label>
          <label>
            New password
            <input
              name="password"
              type="password"
              minLength={8}
              maxLength={128}
              required
              autoComplete="new-password"
            />
          </label>
        </MutationForm>
      </section>
      <section className="panel screen-section">
        <h2>Other sessions</h2>
        <p>
          Keep this session and sign out other devices that use this account.
        </p>
        <MutationForm
          endpoint="profile/sessions/"
          label="Sign out other devices"
        >
          <label>
            Confirm current password
            <input
              name="current"
              type="password"
              required
              autoComplete="current-password"
            />
          </label>
        </MutationForm>
      </section>
      {user.role !== "student" && auth.data?.mfa_available !== false && (
        <section className="panel screen-section">
          <h2>Multi-factor authentication</h2>
          {user.mfa ? (
            <p>Authenticator is enabled.</p>
          ) : (
            <>
              <p>
                Add the setup URI to your authenticator, then enter its current
                code to confirm.
              </p>
              {uri && <p className="notice code">{uri}</p>}
              <MutationForm
                endpoint="mfa/"
                label={uri ? "Verify authenticator" : "Generate setup URI"}
                transform={(d) => ({
                  password: d.get("password"),
                  ...(uri ? { token: d.get("token") } : {}),
                })}
                onSuccess={async (d: { uri?: string }) => {
                  if (d.uri) setUri(d.uri);
                  else {
                    setUri("");
                    await cache.invalidateQueries({ queryKey: ["session"] });
                    await cache.invalidateQueries({ queryKey: ["mfa"] });
                  }
                }}
              >
                <label>
                  Password
                  <input
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    required
                  />
                </label>
                {uri && (
                  <label>
                    Verification code
                    <input
                      name="token"
                      inputMode="numeric"
                      pattern="[0-9]{6}"
                      required
                    />
                  </label>
                )}
              </MutationForm>
            </>
          )}
        </section>
      )}
    </>
  );
}
