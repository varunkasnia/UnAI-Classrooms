import Link from "next/link";

export default function Page() {
  return (
    <article className="prose">
      <div className="eyebrow">SUPPORT</div>
      <h1>Help & privacy</h1>
      <h2>Access your workspace</h2>
      <p>
        Use the instructor-provided institution slug and username. If you are
        new or need a password reset, ask your institution for a one-time code
        and{" "}
        <Link className="text-link" href="/activate">
          set up your password
        </Link>
        .
      </p>
      <h2>Who can see your work</h2>
      <p>
        Your assigned teachers can see submissions from their own batches. Your
        dean can view cohort outcomes and manage institutional accounts. The
        platform operator manages institutional licensing and curriculum.
        Students can view their own grades and history.
      </p>
      <h2>Data and controls</h2>
      <p>
        PracticX stores account details, course activity, experiment
        submissions, notes, grades and administrative audit records. You can
        edit notes and use profile settings to manage preferences. Contact your
        institution for access, correction, retention and deletion requests.
      </p>
      <h2>Using the virtual lab</h2>
      <p>
        Use the Parts drawer and Connection panel for keyboard placement and
        wiring. On a phone, run the guided scene and review telemetry. Use a
        larger screen for assembly. The simulation models planar kinematics and
        simplified digital signals.
      </p>
    </article>
  );
}
