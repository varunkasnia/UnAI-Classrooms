import { Suspense } from "react";
import { Login } from "./login";
export default function Page() {
  return (
    <Suspense fallback={<p>Opening sign-in…</p>}>
      <Login />
    </Suspense>
  );
}
