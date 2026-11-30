"use client";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Play } from "lucide-react";
import Link from "next/link";
import { session } from "../api";

export function HomeActions({ compact = false }: { compact?: boolean }) {
  const { data } = useQuery({ queryKey: ["session"], queryFn: session });
  const user = data?.user;
  const href =
    user?.role === "student"
      ? compact
        ? "/learn/1"
        : "/lab"
      : user
        ? "/studio"
        : compact
          ? "/catalog#chapter-01"
          : "/login?next=/lab";
  return (
    <Link
      href={href}
      className={compact ? "button outline-btn" : "button hero-primary"}
    >
      {compact ? (
        <ArrowUpRight size={17} />
      ) : (
        <Play size={16} fill="currentColor" />
      )}
      {user?.role === "student"
        ? compact
          ? "Open chapter"
          : "Launch workshop"
        : user
          ? "Open dashboard"
          : compact
            ? "Explore chapter"
            : "Open workshop"}
    </Link>
  );
}
