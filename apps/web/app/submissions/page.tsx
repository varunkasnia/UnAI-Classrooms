import { Suspense } from "react";
import { Submissions } from "./submissions";
export default function Page() {
  return (
    <Suspense fallback={<p>Loading submissions…</p>}>
      <Submissions />
    </Suspense>
  );
}
