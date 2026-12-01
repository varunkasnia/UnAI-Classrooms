import { Suspense } from "react";
import { SkyAuthPage } from "../components/sky-auth-page";

export default function Page() {
  return (
    <Suspense fallback={<p>Opening sign-up…</p>}>
      <SkyAuthPage initialMode="signup" />
    </Suspense>
  );
}
