"use client";

import { motion } from "motion/react";
import Image from "next/image";
import { ModuleIconTile, type ModuleKey } from "./brand-icons";

interface MarqueeCardData {
  id: string;
  kind: ModuleKey;
  title: string;
  query: string;
  bodyPrefix: string;
  highlight?: string;
  bodySuffix: string;
  sources?: { num: number; host: string; path: string }[];
  thumb?: { src: string; caption: string };
  status: string;
  statusTone: "green" | "red";
  tilt: number;
}

const MARQUEE_CARDS: MarqueeCardData[] = [
  {
    id: "sim-1",
    kind: "sim",
    title: "Circuit Bench",
    query: "5V LED circuit without a limiting resistor",
    bodyPrefix:
      "Connecting the red LED directly across the 5 V rail pulls 140 mA through the junction and triggers immediate thermal fault.",
    bodySuffix: "",
    sources: [
      { num: 1, host: "bosoq.lab", path: "/ch01/kvl-loop" },
      { num: 2, host: "bosoq.lab", path: "/ch01/resistor-sizing" },
    ],
    status: "Fault caught: overcurrent",
    statusTone: "red",
    tilt: -2,
  },
  {
    id: "sim-2",
    kind: "circuit",
    title: "SCARA Lab",
    query: "Can Chapter 01 run deterministic sorting?",
    bodyPrefix: "Yes, every trajectory in ",
    highlight: "BOSOQ",
    bodySuffix:
      " runs in a deterministic worker with encoder quantization and server-side replay parity.",
    thumb: { src: "/images/lab-arm.jpg", caption: "bosoq.lab/ch01" },
    status: "Verified 10/10 sorted",
    statusTone: "green",
    tilt: 1.8,
  },
  {
    id: "sim-3",
    kind: "sensor",
    title: "Rover Studio",
    query: "Ultrasonic sensor avoidance at 0.8 m/s",
    bodyPrefix:
      "Combine dual quadrature encoders with a 40 Hz ultrasonic sweep so ",
    highlight: "BOSOQ",
    bodySuffix: " stops cleanly before obstacle contact.",
    sources: [
      { num: 1, host: "docs.bosoq.lab", path: "/sensors/hc-sr04" },
      { num: 2, host: "bosoq.lab", path: "/rover/pid-control" },
    ],
    status: "Rover clearance #1",
    statusTone: "green",
    tilt: -1.6,
  },
  {
    id: "sim-4",
    kind: "arm",
    title: "Kinematics",
    query: "2-link inverse kinematics elbow-up branch",
    bodyPrefix: "Joint bounds stay within ±135° while ",
    highlight: "BOSOQ",
    bodySuffix:
      " validates segment clearance around the conveyor fixture on every frame.",
    sources: [
      { num: 1, host: "bosoq.lab", path: "/kinematics/fk-ik" },
      { num: 2, host: "bosoq.lab", path: "/replay/seed-73" },
    ],
    status: "Zero collisions · 1.10s",
    statusTone: "green",
    tilt: 2,
  },
  {
    id: "sim-5",
    kind: "rover",
    title: "Quadruped",
    query: "Four-legged trot gait phase offset",
    bodyPrefix:
      "Pair diagonal leg servos with a 180° phase shift to maintain static margin across step transitions.",
    bodySuffix: "",
    thumb: { src: "/images/lab-quadruped.jpg", caption: "bosoq.lab/gait" },
    status: "Stability margin verified",
    statusTone: "green",
    tilt: -1.8,
  },
];

function MarqueeCard({ card }: { card: MarqueeCardData }) {
  return (
    <article
      className="av-mcard"
      style={{ ["--card-tilt" as string]: `${card.tilt}deg` }}
    >
      <div className="av-mcard-top">
        <span className="av-mcard-brand">
          <ModuleIconTile kind={card.kind} size="xs" />
          <strong>{card.title}</strong>
        </span>
        <span className="av-mcard-query">{card.query}</span>
      </div>

      <div className="av-mcard-mid">
        <p className="av-mcard-copy">
          {card.bodyPrefix}
          {card.highlight && (
            <mark className="av-green-mark">{card.highlight}</mark>
          )}
          {card.bodySuffix}
        </p>

        {card.thumb && (
          <div className="av-mcard-thumb">
            <Image
              src={card.thumb.src}
              alt={card.title}
              width={110}
              height={84}
              loading="eager"
              unoptimized
            />
            <span>{card.thumb.caption}</span>
          </div>
        )}
      </div>

      {card.sources && (
        <div className="av-mcard-sources">
          <span className="av-micro-label">Modules</span>
          <div className="av-mcard-source-list">
            {card.sources.map((s) => (
              <div key={s.num} className="av-mcard-source-row">
                <span className="av-src-num">{s.num}</span>
                <strong>{s.host}</strong>
                <span>{s.path}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="av-mcard-foot">
        <span className={`av-mcard-status is-${card.statusTone}`}>
          <i className="av-dot" />
          {card.status}
        </span>
        <span className="av-mcard-time">Today</span>
      </div>
    </article>
  );
}

export function MarqueeSection() {
  return (
    <section className="av-marquee-sec">
      <div className="av-container">
        <motion.div
          className="av-split-head"
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.1 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        >
          <h2>
            Students stopped
            <br />
            watching. They build.
          </h2>
          <p>
            Every day, students open BOSOQ to wire circuits, tune actuators, and
            verify kinematics in 3D. Here are real robotics checks running live
            inside the browser workspace.
          </p>
        </motion.div>
      </div>

      <div className="av-marquee-viewport" aria-label="Live simulation scenarios">
        <div className="av-marquee-track">
          <div className="av-marquee-group">
            {MARQUEE_CARDS.map((card) => (
              <MarqueeCard key={`a-${card.id}`} card={card} />
            ))}
          </div>
          <div className="av-marquee-group" aria-hidden="true">
            {MARQUEE_CARDS.map((card) => (
              <MarqueeCard key={`b-${card.id}`} card={card} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

