import { Suspense } from "react";
import { SkyAuthPage } from "../components/sky-auth-page";

export default function Page() {
  return (
    <Suspense fallback={<p>Opening activation…</p>}>
      <SkyAuthPage initialMode="signup" />
    </Suspense>
  );
}
