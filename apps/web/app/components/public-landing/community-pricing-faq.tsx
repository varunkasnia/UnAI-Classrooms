"use client";

import { ArrowRight, Check, Minus, Plus } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { BosoqLogo } from "../bosoq-logo";
import {
  BosoqEyesMark,
  GlossPillButton,
  ModuleIconTile,
  type ModuleKey,
} from "./brand-icons";

const STORIES_COL_MID = [
  {
    quote:
      "It is the first browser lab that answers what every student asks: why did this circuit trip, and how do I wire it safely?",
    author: "Dr. Rohan Mehta",
    role: "Lab Coordinator · Robotics Dept.",
    initials: "RM",
    bg: "#e0e7ff",
    fg: "#3730a3",
  },
  {
    quote:
      "We assign Chapter 01 before hardware bench week. Watching students debug inverse kinematics and encoder timing in advance cuts bench damage to zero.\n\nEvery replay matches server grading deterministically.",
    author: "Ananya Verma",
    role: "Faculty Lead · Mechatronics",
    initials: "AV",
    bg: "#fce7f3",
    fg: "#9d174d",
  },
] as const;

const STORIES_COL_RIGHT = [
  {
    quote:
      "The inline checkpoint hints are the part I did not expect to love. They pinpoint the exact wire or resistor value instead of leaving students stuck.",
    author: "Kabir Nair",
    role: "Teaching Assistant · Controls",
    initials: "KN",
    bg: "#dcfce7",
    fg: "#166534",
  },
  {
    quote:
      "Our cohort moved from trial-and-error breadboarding to passing 10/10 sorted parts in a single afternoon session.",
    author: "Neha Kulkarni",
    role: "Robotics Club President",
    initials: "NK",
    bg: "#fef3c7",
    fg: "#92400e",
  },
  {
    quote:
      "Zero installs for the entire batch. Everyone opened Chapter 01 in Chrome and ran their first verified build within two minutes.",
    author: "Siddharth Rao",
    role: "Program Dean · Engineering",
    initials: "SR",
    bg: "#e0f2fe",
    fg: "#075985",
  },
] as const;

const PRICING_TIERS: {
  name: string;
  desc: string;
  monthly: number;
  yearly: number;
  dark?: boolean;
  popular?: boolean;
  engines: ModuleKey[];
  enginesLabel: string;
  ctaLabel: string;
  ctaHref: string;
  includesHeading: string;
  features: string[];
}[] = [
  {
    name: "Student",
    desc: "For individual learners building robotics fundamentals in the browser.",
    monthly: 0,
    yearly: 0,
    engines: ["rover", "arm", "circuit", "sim"],
    enginesLabel: "Core lab tools",
    ctaLabel: "Start for free",
    ctaHref: "/signup",
    includesHeading: "STUDENT INCLUDES",
    features: [
      "Full Chapter 01 executable SCARA lab",
      "Interactive circuit & wiring bench",
      "Instant deterministic replay checks",
      "Worked calculations & 12-item quiz",
      "Personal notes & revisioned drafts",
      "Zero hardware or install required",
    ],
  },
  {
    name: "Classroom",
    desc: "For instructors running cohorts with verified grading and roster tracking.",
    monthly: 39,
    yearly: 29,
    dark: true,
    popular: true,
    engines: ["rover", "arm", "circuit", "sensor", "sim", "controller"],
    enginesLabel: "All studio modules",
    ctaLabel: "Get started",
    ctaHref: "/signup",
    includesHeading: "EVERYTHING IN STUDENT, PLUS",
    features: [
      "Up to 150 students per active cohort",
      "Transactional CSV & XLSX roster import",
      "Server-verified replay rubric grading",
      "Reasoned instructor grade overrides",
      "One-use invitation & recovery codes",
      "Downloadable cohort & student reports",
      "Full 15-chapter curriculum roadmap",
    ],
  },
  {
    name: "Institution",
    desc: "For universities managing multi-batch engineering departments.",
    monthly: 129,
    yearly: 99,
    engines: ["rover", "arm", "circuit", "sensor", "sim", "controller"],
    enginesLabel: "Full campus suite",
    ctaLabel: "Request a demo",
    ctaHref: "/request-demo",
    includesHeading: "EVERYTHING IN CLASSROOM, PLUS",
    features: [
      "Unlimited batches & dean aggregates",
      "Version-pinned curriculum authoring",
      "Strict tenant-isolated API & reports",
      "Staff TOTP authenticator enforcement",
      "Personal-data & roster compliance export",
      "Dedicated onboarding & faculty support",
    ],
  },
];

const FAQ_GROUPS = [
  {
    heading: "Getting started",
    items: [
      {
        q: "Is BOSOQ just video tutorials with quizzes?",
        a: [
          "No. BOSOQ is an interactive engineering workbench where students place components, connect typed wires, calibrate joints, and execute deterministic physics simulations directly in the browser.",
          "Readings and worked calculations sit directly beside the live Chapter 01 workshop so theory connects immediately to motion and telemetry.",
        ],
      },
      {
        q: "Which robotics chapters are live right now?",
        a: [
          "Chapter 01 (SCARA-inspired sorting cell, original lessons, diagrams, worked calculations, 12-question assessment, and verified replay) is live and executable today. Chapters 02 through 15 follow in the structured roadmap.",
        ],
      },
      {
        q: "How long does classroom setup take?",
        a: [
          "Under two minutes. Nothing needs to be installed on lab machines — students activate their account with an access code and launch directly in any modern browser.",
        ],
      },
    ],
  },
  {
    heading: "How simulations work",
    items: [
      {
        q: "How does BOSOQ verify student builds fairly?",
        a: [
          "The exact same deterministic simulation engine runs in the browser Web Worker and on the server during grading. Submissions replay from immutable attempt inputs so scores are reproducible and auditable.",
        ],
      },
      {
        q: "Can students break components or test bad wiring safely?",
        a: [
          "Yes — incompatible connections, missing stops, joint overloads, and fixture collisions are caught immediately with clear diagnostics, letting learners experiment fearlessly.",
        ],
      },
      {
        q: "Do drafts save automatically if a student closes the tab?",
        a: [
          "Yes. Revisioned workspace drafts preserve component layouts and wiring across sessions so students can iterate and submit whenever ready.",
        ],
      },
    ],
  },
  {
    heading: "Plans and classrooms",
    items: [
      {
        q: "How is student and institution data isolated?",
        a: [
          "Every authenticated query is strictly scoped to the user's institution and role (founder, dean, teacher, student). Cross-institution access is rejected at the API layer.",
        ],
      },
      {
        q: "Can instructors override or review automated grades?",
        a: [
          "Yes. Teachers can inspect full replay telemetry for every attempt and record reasoned grade overrides alongside the computed rubric.",
        ],
      },
      {
        q: "Do you work with universities and STEM academies?",
        a: [
          "Yes — request a 15-minute walkthrough through our demo page to provision an isolated institution workspace and batch.",
        ],
      },
    ],
  },
] as const;

export function CommunityPricingFaq() {
  const [openKey, setOpenKey] = useState<string>("0-0");

  return (
    <>
      {/* 8. Community / Classroom Showcase Bento */}
      <section id="community" className="av-section">
        <div className="av-container">
          <motion.div
            className="av-center-head"
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.35 }}
            transition={{ duration: 0.5 }}
          >
            <span className="av-pill-eyebrow">COMMUNITY</span>
            <h2>Loved by learners and robotics faculty</h2>
            <p>
              Students, clubs, and engineering instructors use BOSOQ to move
              from passive lectures to verified hands-on robotics builds.
            </p>
          </motion.div>

          <div className="av-comm-grid">
            {/* Tall Featured Deep-Blue Gradient Spotlight Card */}
            <motion.article
              className="av-comm-hero-card"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55 }}
            >
              <div className="av-comm-author">
                <span className="av-comm-avatar is-light">PR</span>
                <div>
                  <strong>Priya Raman</strong>
                  <span>Robotics Lab Lead · Engineering</span>
                </div>
              </div>

              <div className="av-comm-hero-quote">
                <p>
                  Half our first-year students used to get stuck on wiring
                  faults before seeing anything move. BOSOQ showed every student
                  which connection failed and why.
                </p>
                <p>
                  Within one semester, nearly the entire batch completed the
                  Chapter 01 sorting cell with zero collisions.
                </p>
              </div>

              <div className="av-comm-hero-stat">
                <div className="av-stat-nums">
                  <span className="av-stat-old">12%</span>
                  <strong>94%</strong>
                </div>
                <p>
                  of students pass Chapter 01 deterministic replay on their
                  first lab cycle
                </p>
              </div>
            </motion.article>

            {/* Middle Column */}
            <div className="av-comm-col">
              {STORIES_COL_MID.map((story, idx) => (
                <motion.article
                  key={story.author}
                  className="av-comm-card"
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.45, delay: 0.06 * idx }}
                >
                  <div className="av-comm-quote">
                    {story.quote.split("\n\n").map((para) => (
                      <p key={para}>{para}</p>
                    ))}
                  </div>
                  <div className="av-comm-author">
                    <span
                      className="av-comm-avatar"
                      style={{ background: story.bg, color: story.fg }}
                    >
                      {story.initials}
                    </span>
                    <div>
                      <strong>{story.author}</strong>
                      <span>{story.role}</span>
                    </div>
                  </div>
                </motion.article>
              ))}
            </div>

            {/* Right Column */}
            <div className="av-comm-col">
              {STORIES_COL_RIGHT.map((story, idx) => (
                <motion.article
                  key={story.author}
                  className="av-comm-card"
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.45, delay: 0.06 * idx }}
                >
                  <div className="av-comm-quote">
                    <p>{story.quote}</p>
                  </div>
                  <div className="av-comm-author">
                    <span
                      className="av-comm-avatar"
                      style={{ background: story.bg, color: story.fg }}
                    >
                      {story.initials}
                    </span>
                    <div>
                      <strong>{story.author}</strong>
                      <span>{story.role}</span>
                    </div>
                  </div>
                </motion.article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 9. Pricing Section (Exact Reference Cards) */}
      <section id="pricing" className="av-section">
        <div className="av-container">
          <motion.div
            className="av-center-head"
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.35 }}
            transition={{ duration: 0.5 }}
          >
            <span className="av-pill-eyebrow">PRICING</span>
            <h2>Simple plans for every robotics lab</h2>
            <p>
              Start building free in Chapter 01. Scale seamlessly to full
              classrooms and university departments.
            </p>
          </motion.div>

          <div className="bosoq-pricing-grid" aria-label="Pricing plans">
            {/* Card 1: Individuals */}
            <section className="bosoq-pcard bosoq-pcard--individuals">
              <div className="bosoq-pcard-bg" aria-hidden="true">
                <svg className="bosoq-pcard-pattern" xmlns="http://www.w3.org/2000/svg" width="100%" height="250">
                  <defs>
                    <pattern id="brick-pattern" width="44" height="32" patternUnits="userSpaceOnUse">
                      <path
                        d="M0 0 H44 M0 16 H44 M0 0 V16 M22 16 V32"
                        fill="none"
                        stroke="#e8c3b0"
                        strokeOpacity="0.34"
                        strokeWidth="1"
                      />
                      <rect x="1" y="1" width="42" height="14" fill="#ffffff" fillOpacity="0.16" />
                      <rect x="23" y="17" width="20" height="14" fill="#ffffff" fillOpacity="0.22" />
                    </pattern>
                  </defs>
                  <rect width="100%" height="100%" fill="url(#brick-pattern)" />
                </svg>
              </div>

              <div className="bosoq-pcard-content">
                <h3 className="bosoq-pcard-name">Individuals</h3>
                <div className="bosoq-pcard-starts">Starts at</div>
                <div className="bosoq-pcard-price-row">
                  <span className="bosoq-pcard-amount">$0</span>
                  <span className="bosoq-pcard-period">per month/user</span>
                </div>
                <p className="bosoq-pcard-desc">
                  Good for individuals who are just starting out and simply want the essentials.
                </p>
                <Link href="/signup" className="bosoq-pcard-cta bosoq-pcard-cta--outline">
                  Get started
                </Link>

                <div className="bosoq-pcard-divider" />

                <h4 className="bosoq-pcard-ftitle">Free, forever</h4>
                <ul className="bosoq-pcard-flist">
                  {[
                    "1 user",
                    "Unlimited calendars",
                    "Unlimited event types",
                    "Workflows",
                    "Integrate with your favorite apps",
                    "Accept payments via Stripe",
                  ].map((feat) => (
                    <li key={feat}>
                      <svg className="bosoq-pcard-check" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M3.2 8.4 6.5 11.7 13 4.5" />
                      </svg>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            {/* Card 2: Teams */}
            <section className="bosoq-pcard bosoq-pcard--teams">
              <div className="bosoq-pcard-badge">30 days free trial</div>

              <div className="bosoq-pcard-bg" aria-hidden="true">
                <svg className="bosoq-pcard-pattern" xmlns="http://www.w3.org/2000/svg" width="100%" height="250">
                  <defs>
                    <pattern id="dots-pattern" width="36" height="36" patternUnits="userSpaceOnUse">
                      <circle cx="6" cy="6" r="1.4" fill="#9eaaf0" fillOpacity="0.4" />
                      <circle cx="24" cy="6" r="1.3" fill="#ffffff" fillOpacity="0.85" />
                      <circle cx="15" cy="15" r="1.1" fill="#8f9de8" fillOpacity="0.3" />
                      <circle cx="33" cy="15" r="1.5" fill="#a7b3f3" fillOpacity="0.45" />
                      <circle cx="6" cy="24" r="1.4" fill="#ffffff" fillOpacity="0.8" />
                      <circle cx="24" cy="24" r="1.3" fill="#95a3eb" fillOpacity="0.38" />
                      <circle cx="15" cy="33" r="1.4" fill="#ffffff" fillOpacity="0.7" />
                      <circle cx="33" cy="33" r="1.1" fill="#8f9de8" fillOpacity="0.32" />
                    </pattern>
                  </defs>
                  <rect width="100%" height="100%" fill="url(#dots-pattern)" />
                </svg>
              </div>

              <div className="bosoq-pcard-content">
                <h3 className="bosoq-pcard-name">Teams</h3>
                <div className="bosoq-pcard-starts">Starts at</div>
                <div className="bosoq-pcard-price-row">
                  <span className="bosoq-pcard-amount">$12</span>
                  <span className="bosoq-pcard-period">per month/user</span>
                </div>
                <p className="bosoq-pcard-desc">
                  Highly recommended for small teams who seek to upgrade their time &amp; perform.
                </p>
                <Link href="/signup" className="bosoq-pcard-cta bosoq-pcard-cta--primary">
                  Get started
                </Link>

                <div className="bosoq-pcard-divider" />

                <h4 className="bosoq-pcard-ftitle">Free plan features, plus:</h4>
                <ul className="bosoq-pcard-flist">
                  {[
                    "1 team",
                    "Schedule meetings as a team",
                    "Round-Robin, Fixed Round-Robin",
                    "Collective Events",
                    "Advanced Routing Forms",
                    "Team Workflows",
                  ].map((feat) => (
                    <li key={feat}>
                      <svg className="bosoq-pcard-check" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M3.2 8.4 6.5 11.7 13 4.5" />
                      </svg>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            {/* Card 3: Enterprise */}
            <section className="bosoq-pcard bosoq-pcard--enterprise">
              <div className="bosoq-pcard-bg" aria-hidden="true">
                <svg className="bosoq-pcard-pattern" xmlns="http://www.w3.org/2000/svg" width="100%" height="250">
                  <defs>
                    <pattern id="maze-pattern" width="48" height="48" patternUnits="userSpaceOnUse">
                      <path
                        d="M0 0 H48 V48 H0 Z
                           M0 12 H12 V24 H24 V12 H36 V36 H12 V48
                           M24 0 V12
                           M36 0 V6 H42 V24 H36
                           M12 36 H0
                           M24 24 V36
                           M36 36 V48"
                        fill="none"
                        stroke="#9fd6de"
                        strokeOpacity="0.42"
                        strokeWidth="1.15"
                      />
                    </pattern>
                  </defs>
                  <rect width="100%" height="100%" fill="url(#maze-pattern)" />
                </svg>
              </div>

              <div className="bosoq-pcard-content">
                <h3 className="bosoq-pcard-name">Enterprise</h3>
                <div className="bosoq-pcard-starts">Starts at</div>
                <div className="bosoq-pcard-price-row">
                  <span className="bosoq-pcard-amount">$15k</span>
                  <span className="bosoq-pcard-period">per year</span>
                </div>
                <p className="bosoq-pcard-desc">
                  Robust scheduling for larger teams looking to have more control, privacy &amp; security.
                </p>
                <Link href="/request-demo" className="bosoq-pcard-cta bosoq-pcard-cta--outline">
                  Contact us
                </Link>

                <div className="bosoq-pcard-divider" />

                <h4 className="bosoq-pcard-ftitle">Organization plan features, plus:</h4>
                <ul className="bosoq-pcard-flist">
                  {[
                    "1 parent team and unlimited sub-teams",
                    "Organization workflows",
                    "Insights - analyze your booking data",
                    "Active directory sync",
                    "24/7 Email, Chat and Phone support",
                    "Sync your HRIS tools",
                  ].map((feat) => (
                    <li key={feat}>
                      <svg className="bosoq-pcard-check" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M3.2 8.4 6.5 11.7 13 4.5" />
                      </svg>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          </div>
        </div>
      </section>

      {/* 10. Grouped FAQ Section with Animated Chat Cluster */}
      <section id="faq" className="av-section">
        <div className="av-container av-faq-container">
          <div className="av-faq-header">
            <div>
              <span className="av-pill-eyebrow">FAQ</span>
              <h2>Questions, answered</h2>
              <p>
                What BOSOQ simulates, how grading replays work, and how
                classrooms onboard. Still stuck?{" "}
                <Link href="/request-demo" className="av-inline-link">
                  Talk to us
                </Link>
                .
              </p>
            </div>

            {/* Animated Chat Preview Cluster */}
            <div className="av-faq-chat" aria-hidden="true">
              <motion.div
                className="av-chat-q"
                initial={{ opacity: 0, x: 14 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4 }}
              >
                Can I build without hardware?
              </motion.div>
              <motion.div
                className="av-chat-typing"
                initial={{ opacity: 0, x: -12 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: 0.14 }}
              >
                <ModuleIconTile kind="arm" size="xs" />
                <ModuleIconTile kind="circuit" size="xs" />
                <ModuleIconTile kind="sim" size="xs" />
                <span className="av-typing-dots">
                  <i />
                  <i />
                  <i />
                </span>
              </motion.div>
              <motion.div
                className="av-chat-a"
                initial={{ opacity: 0, y: 8 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: 0.28 }}
              >
                Yes — everything runs live in your browser.
              </motion.div>
            </div>
          </div>

          <div className="av-faq-groups">
            {FAQ_GROUPS.map((group, gIdx) => (
              <div key={group.heading} className="av-faq-group">
                <h3>{group.heading}</h3>
                <div className="av-faq-list">
                  {group.items.map((item, iIdx) => {
                    const key = `${gIdx}-${iIdx}`;
                    const open = openKey === key;
                    return (
                      <div
                        key={item.q}
                        className={`av-faq-item ${open ? "is-open" : ""}`}
                      >
                        <button
                          type="button"
                          className="av-faq-trigger"
                          aria-expanded={open}
                          onClick={() => setOpenKey(open ? "" : key)}
                        >
                          <span>{item.q}</span>
                          <span
                            className={`av-faq-icon ${open ? "is-open" : ""}`}
                            aria-hidden="true"
                          >
                            {open ? <Minus size={15} /> : <Plus size={15} />}
                          </span>
                        </button>
                        <AnimatePresence initial={false}>
                          {open && (
                            <motion.div
                              key="ans"
                              className="av-faq-body"
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: "auto" }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{
                                duration: 0.26,
                                ease: [0.22, 1, 0.36, 1],
                              }}
                            >
                              <div className="av-faq-body-inner">
                                {item.a.map((para) => (
                                  <p key={para}>{para}</p>
                                ))}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 11. Final Centered CTA */}
      <section id="start" className="av-final-cta">
        <div className="av-container">
          <motion.div
            className="av-final-inner"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.35 }}
            transition={{ duration: 0.55 }}
          >
            <motion.div
              className="av-final-app-icon"
              whileHover={{ scale: 1.06, rotate: -2 }}
              transition={{ type: "spring", stiffness: 360, damping: 22 }}
              aria-hidden="true"
            >
              <BosoqEyesMark size={30} color="#ffffff" />
            </motion.div>

            <h2>
              Build your first
              <br />
              robot today
            </h2>
            <p>
              Create an account in seconds. Open Chapter 01 in your browser,
              wire circuits, calibrate joints, and verify your build live.
            </p>

            <div className="av-final-actions">
              <GlossPillButton href="/signup">Start for free</GlossPillButton>
              <Link href="/request-demo" className="av-final-demo-link">
                Book a 15-minute demo <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 12. Clean Multi-Column Footer */}
      <footer className="av-footer">
        <div className="av-container">
          <div className="av-footer-grid">
            <div className="av-footer-brand">
              <Link href="/" aria-label="BOSOQ home">
                <BosoqLogo height={20} />
              </Link>
              <p>
                Interactive robotics learning. Assemble mechanisms, wire
                circuits, and verify builds in your browser.
              </p>
              <span className="av-status-pill">
                <i className="av-dot" /> Chapter 01 simulator online
              </span>
            </div>

            <div className="av-footer-col">
              <strong>Product</strong>
              <a href="#features">Features</a>
              <a href="#how-it-works">How it works</a>
              <a href="#pricing">Pricing</a>
              <Link href="/catalog">Curriculum</Link>
            </div>

            <div className="av-footer-col">
              <strong>Modules</strong>
              <Link href="/catalog#chapter-01">SCARA Cell</Link>
              <Link href="/catalog">Arduino Rover</Link>
              <Link href="/catalog">Robotic Arm</Link>
              <Link href="/catalog">Quadruped</Link>
              <Link href="/catalog">Autonomous Drone</Link>
            </div>

            <div className="av-footer-col">
              <strong>Resources</strong>
              <Link href="/catalog">Lab Guides</Link>
              <a href="#faq">FAQ</a>
              <Link href="/login">Student Login</Link>
              <Link href="/signup">Activate Code</Link>
            </div>

            <div className="av-footer-col">
              <strong>Company</strong>
              <a href="#community">Community</a>
              <Link href="/request-demo">Book a demo</Link>
              <Link href="/privacy">Privacy Policy</Link>
              <Link href="/request-demo">Contact</Link>
            </div>
          </div>

          <div className="av-footer-bottom">
            <span>© {new Date().getFullYear()} BOSOQ. All rights reserved.</span>
            <div className="av-footer-legal">
              <Link href="/privacy">Privacy</Link>
              <Link href="/privacy">Terms</Link>
              <Link href="/privacy">Security</Link>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}

