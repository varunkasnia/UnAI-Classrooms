import type { Metadata } from "next";
import { ProfileView } from "./profile-view";

export const metadata: Metadata = {
  title: "Profile — BOSOQ Robotics Studio",
  description:
    "Your BOSOQ builder profile, verified simulation runs, activity streak, and robotics telemetry.",
};

export default function ProfilePage() {
  return <ProfileView />;
}

