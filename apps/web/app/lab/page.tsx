"use client";
import dynamic from "next/dynamic";
import { Access } from "../components/access";

const Workshop = dynamic(() => import("./workshop").then((m) => m.Workshop), {
  ssr: false,
  loading: () => (
    <p className="lab-loading" role="status">
      Loading the workshop engine…
    </p>
  ),
});
export default function Page() {
  return (
    <Access roles={["student"]}>
      <Workshop />
    </Access>
  );
}
