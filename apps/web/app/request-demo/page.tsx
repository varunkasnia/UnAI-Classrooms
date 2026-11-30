"use client";
import { useState } from "react";
import { MutationForm } from "../components/mutation-form";
export default function Page() {
  const [done, setDone] = useState(false);
  return (
    <section className="panel form-card">
      <div className="eyebrow">FOR INSTITUTIONS</div>
      <h1>Request a demo</h1>
      <p>
        Tell us about your institution and the robotics classes you support.
      </p>
      {done ? (
        <p className="notice" role="status">
          Your institution’s demo request was recorded.
        </p>
      ) : (
        <MutationForm
          endpoint="catalog/"
          label="Send request"
          onSuccess={() => setDone(true)}
        >
          <label>
            Institution
            <input
              name="institution"
              autoComplete="organization"
              required
              maxLength={120}
            />
          </label>
          <label>
            Work email
            <input type="email" name="email" autoComplete="email" required />
          </label>
          <label>
            What would you like to explore?
            <textarea name="message" maxLength={1500} />
          </label>
        </MutationForm>
      )}
    </section>
  );
}
