"use client";

import {
  Award,
  ChevronRight,
  Flame,
  MessageSquare,
  Share2,
  Trophy,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";

type CommunityTab = "Discussions" | "Shared builds" | "Challenges" | "Leaderboards";

const emptySubscribe = () => () => {};
function useLoggedInPreview() {
  return useSyncExternalStore(
    emptySubscribe,
    () =>
      new URLSearchParams(window.location.search).get("preview") ===
      "logged-in",
    () => false,
  );
}

const DISCUSSIONS = [
  {
    id: "d1",
    title: "Best PID damping values for Chapter 01 SCARA sorting cell?",
    author: "Aarav Mehta",
    tag: "Chapter 01 · Kinematics",
    replies: 18,
    votes: 42,
    updated: "2h ago",
  },
  {
    id: "d2",
    title: "Preventing E-stop bounce when conveyor sensor fires on edge",
    author: "Meera Nair",
    tag: "Safety & Timing",
    replies: 11,
    votes: 29,
    updated: "5h ago",
  },
  {
    id: "d3",
    title: "How to read binary timing probe traces for 5/5 verified passes",
    author: "Kabir Verma",
    tag: "Telemetry Probe",
    replies: 24,
    votes: 67,
    updated: "1d ago",
  },
];

const SHARED_BUILDS = [
  {
    id: "b1",
    title: "Sub-1.0s SCARA Sorting Cell",
    builder: "Rohan Kulkarni",
    badge: "Verified 100/100",
    image: "/images/lab-arm.jpg",
    summary: "Optimized pick-place dwell and zero-overshoot belt stop timing.",
  },
  {
    id: "b2",
    title: "4-Wheel Differential Rover Blueprint",
    builder: "Ananya Iyer",
    badge: "Community Showcase",
    image: "/images/lab-rover.jpg",
    summary: "Encoder-balanced wheel drive concept preparing for Chapter 02.",
  },
  {
    id: "b3",
    title: "Quadruped Servo Gait Study",
    builder: "Dev Patel",
    badge: "Design Preview",
    image: "/images/lab-quadruped.jpg",
    summary: "Inverse-kinematic trot gait torque profile and center-of-mass plot.",
  },
];

const CHALLENGES = [
  {
    id: "c1",
    title: "Chapter 01 Zero-Fault Sprint",
    reward: "+1,200 XP",
    participants: 184,
    status: "Live now",
    desc: "Sort 5/5 parts in under 1.15s average cycle time with zero wiring warnings.",
    href: "/lab",
  },
  {
    id: "c2",
    title: "Emergency Stop Recovery Drill",
    reward: "+650 XP",
    participants: 129,
    status: "Live now",
    desc: "Latch E-stop mid-cycle, verify safe state, reset, and pass server replay.",
    href: "/lab",
  },
];

const LEADERBOARD = [
  { rank: 1, name: "Rohan Kulkarni", handle: "@rohank", runs: 54, accuracy: "99.2%", xp: "9,840 XP" },
  { rank: 2, name: "Bhaumik Sharma", handle: "@bhaumik", runs: 48, accuracy: "98.4%", xp: "7,462 XP" },
  { rank: 3, name: "Meera Nair", handle: "@meeranair", runs: 41, accuracy: "97.6%", xp: "6,910 XP" },
  { rank: 4, name: "Aarav Mehta", handle: "@aaravm", runs: 37, accuracy: "96.8%", xp: "6,120 XP" },
  { rank: 5, name: "Kabir Verma", handle: "@kabirv", runs: 32, accuracy: "95.5%", xp: "5,480 XP" },
];

export function CommunityView() {
  const preview = useLoggedInPreview();
  const [tab, setTab] = useState<CommunityTab>("Discussions");

  return (
    <div className="bui-dash">
      <nav className="bui-crumbs" aria-label="Breadcrumb">
        <Link
          href={preview ? "/?preview=logged-in" : "/"}
          className="bui-crumb-item bui-crumb-link"
        >
          <span className="bui-crumb-badge is-blue">B</span>
          <span>BOSOQ Lab</span>
        </Link>
        <ChevronRight size={13} className="bui-crumb-sep" aria-hidden="true" />
        <span className="bui-crumb-item is-current">
          <Users size={13} aria-hidden="true" />
          <span>Community</span>
        </span>
      </nav>

      <header className="bui-header-row">
        <div>
          <h1>Community</h1>
          <p className="bui-comm-sub">
            Discussions, shared builds, challenges and leaderboards across BOSOQ cohorts.
          </p>
        </div>

        <div className="bui-header-actions">
          <Link href="/lab" className="bui-primary-btn">
            Launch Chapter 01 Lab
          </Link>
        </div>
      </header>

      <div className="bui-comm-tabs" role="tablist" aria-label="Community sections">
        {(
          ["Discussions", "Shared builds", "Challenges", "Leaderboards"] as CommunityTab[]
        ).map((item) => (
          <button
            key={item}
            type="button"
            role="tab"
            aria-selected={tab === item}
            className={"bui-comm-tab" + (tab === item ? " is-active" : "")}
            onClick={() => setTab(item)}
          >
            {item}
          </button>
        ))}
      </div>

      {tab === "Discussions" && (
        <section className="bui-card bui-comm-list">
          {DISCUSSIONS.map((d) => (
            <div key={d.id} className="bui-comm-row">
              <div className="bui-comm-row-main">
                <span className="bui-comm-pill">{d.tag}</span>
                <h3>{d.title}</h3>
                <p>
                  Posted by <strong>{d.author}</strong> · {d.updated}
                </p>
              </div>
              <div className="bui-comm-row-meta">
                <span>
                  <MessageSquare size={14} /> {d.replies}
                </span>
                <span className="bui-comm-votes">▲ {d.votes}</span>
              </div>
            </div>
          ))}
        </section>
      )}

      {tab === "Shared builds" && (
        <section className="bui-comm-grid">
          {SHARED_BUILDS.map((b) => (
            <article key={b.id} className="bui-card bui-comm-build-card">
              <div className="bui-comm-build-img-wrap">
                <img src={b.image} alt={b.title} />
              </div>
              <span className="bui-comm-pill">{b.badge}</span>
              <h3>{b.title}</h3>
              <p>{b.summary}</p>
              <div className="bui-comm-build-foot">
                <span>{b.builder}</span>
                <Link href="/lab" className="bui-comm-link">
                  <Share2 size={13} /> Inspect in lab
                </Link>
              </div>
            </article>
          ))}
        </section>
      )}

      {tab === "Challenges" && (
        <section className="bui-comm-grid is-two">
          {CHALLENGES.map((c) => (
            <article key={c.id} className="bui-card bui-comm-challenge">
              <div className="bui-comm-ch-top">
                <span className="bui-prof-violet-pill">
                  <Flame size={12} /> {c.status}
                </span>
                <span className="bui-comm-reward">{c.reward}</span>
              </div>
              <h3>{c.title}</h3>
              <p>{c.desc}</p>
              <div className="bui-comm-build-foot">
                <span>{c.participants} builders entered</span>
                <Link href={c.href} className="bui-primary-btn">
                  Enter challenge
                </Link>
              </div>
            </article>
          ))}
        </section>
      )}

      {tab === "Leaderboards" && (
        <section className="bui-card bui-comm-list">
          <div className="bui-comm-lb-head">
            <span>Rank</span>
            <span>Builder</span>
            <span>Verified runs</span>
            <span>Accuracy</span>
            <span>Yearly XP</span>
          </div>
          {LEADERBOARD.map((row) => (
            <div key={row.rank} className="bui-comm-lb-row">
              <span className="bui-comm-rank">
                {row.rank === 1 ? <Trophy size={15} /> : <Award size={15} />} #
                {row.rank}
              </span>
              <div className="bui-comm-lb-user">
                <strong>{row.name}</strong>
                <span>{row.handle}</span>
              </div>
              <span>{row.runs}</span>
              <span>{row.accuracy}</span>
              <strong className="bui-comm-xp">{row.xp}</strong>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

