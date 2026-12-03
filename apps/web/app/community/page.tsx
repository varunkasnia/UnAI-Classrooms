import type { Metadata } from "next";
import { CommunityView } from "./community-view";

export const metadata: Metadata = {
  title: "Community — BOSOQ Robotics Studio",
  description:
    "Discussions, shared builds, robotics challenges, and cohort leaderboards on BOSOQ.",
};

export default function CommunityPage() {
  return <CommunityView />;
}

