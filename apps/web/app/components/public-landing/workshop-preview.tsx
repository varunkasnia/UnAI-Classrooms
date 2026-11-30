"use client";

import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  Layers,
  Play,
  SlidersHorizontal,
  Wrench,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

const WORKFLOW_STEPS = [
  {
    num: "01",
    title: "Select components",
    detail:
      "Pick DC gearmotors, wheel encoders, ultrasonic sensors, and an Arduino-class controller from the parts bay.",
    activePart: "DC Gearmotor + Ultrasonic Array",
    telemetry: "4 parts staged · 5 V logic rail",
    progress: 20,
  },
  {
    num: "02",
    title: "Assemble your robot",
    detail:
      "Snap brackets, drive wheels, and sensor mounts onto the engineered chassis with real joint alignment.",
    activePart: "CNC Chassis + Differential Drive",
    telemetry: "Wheelbase 180 mm · 0 collisions",
    progress: 40,
  },
  {
    num: "03",
    title: "Connect the circuits",
    detail:
      "Route power, ground, PWM motor outputs, and sensor feedback channels with instant polarity and fault checks.",
    activePart: "H-Bridge Driver + 5 V Bus",
    telemetry: "12 / 12 terminals verified",
    progress: 60,
  },
  {
    num: "04",
    title: "Program the controller",
    detail:
      "Configure actuator setpoints, sensor thresholds, and closed-loop control logic directly alongside the hardware.",
    activePart: "Controller State Machine",
    telemetry: "50 Hz control loop ready",
    progress: 80,
  },
  {
    num: "05",
    title: "Run the simulation",
    detail:
      "Execute deterministic 3D physics runs, inspect encoder telemetry, diagnose edge cases, and verify your build.",
    activePart: "Deterministic Physics Engine",
    telemetry: "Run passed · 100% targets met",
    progress: 100,
  },
] as const;

const PARTS_LIST = [
  { name: "Main Chassis Deck", spec: "Aluminum · 180 mm", icon: Layers },
  { name: "Microcontroller", spec: "ATmega / 16 MHz", icon: Cpu },
  { name: "Ultrasonic Sensor", spec: "2–400 cm range", icon: SlidersHorizontal },
  { name: "Dual Gearmotors", spec: "6 V · Quadrature", icon: Wrench },
] as const;

export function WorkshopPreview() {
  const [activeIndex, setActiveIndex] = useState(1);
  const current = WORKFLOW_STEPS[activeIndex];

  return (
    <section id="workshop" className="pub-section pub-section-tint">
      <div className="pub-container">
        <div className="pub-section-head">
          <span className="pub-eyebrow">BROWSER WORKSHOP</span>
          <h2>Your workshop. Right inside your browser.</h2>
          <p>
            Learn through interactive experiments instead of passive tutorials.
          </p>
        </div>

        <div className="pub-workshop-shell">
          <div className="pub-workshop-chrome">
            <div className="pub-chrome-dots" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
            <span className="pub-chrome-title">
              BOSOQ 3D Studio · Chapter 01 Interactive Assembly
            </span>
            <div className="pub-chrome-progress">
              <span>Step {current.num} / 05</span>
              <div className="pub-chrome-bar">
                <div style={{ width: `${current.progress}%` }} />
              </div>
            </div>
          </div>

          <div className="pub-workshop-grid">
            <div className="pub-workshop-stage">
              <Image
                src="/images/public-workshop-3d.jpg"
                alt="Interactive 3D robotics assembly workspace showing chassis, motors, controller and wiring"
                width={960}
                height={620}
                loading="eager"
                className="pub-workshop-img"
                unoptimized
              />
              <div className="pub-stage-overlay-top">
                <span className="pub-stage-pill">
                  <Play size={11} fill="currentColor" aria-hidden="true" />
                  3D SIMULATION READY
                </span>
                <span className="pub-stage-readout">{current.telemetry}</span>
              </div>
              <div className="pub-stage-inspector">
                <div>
                  <small>ACTIVE STEP · {current.num}</small>
                  <strong>{current.activePart}</strong>
                  <p>{current.detail}</p>
                </div>
                <span className="pub-stage-check">
                  <CheckCircle2 size={16} aria-hidden="true" />
                  {current.progress}%
                </span>
              </div>
            </div>

            <aside className="pub-workshop-panel" aria-label="Workshop assembly workflow">
              <div className="pub-panel-block">
                <span className="pub-panel-label">ASSEMBLY WORKFLOW</span>
                <ol className="pub-step-list">
                  {WORKFLOW_STEPS.map((step, idx) => (
                    <li key={step.num}>
                      <button
                        type="button"
                        className={
                          idx === activeIndex
                            ? "pub-step-btn active"
                            : "pub-step-btn"
                        }
                        aria-current={idx === activeIndex ? "step" : undefined}
                        onClick={() => setActiveIndex(idx)}
                      >
                        <span className="pub-step-num">{step.num}</span>
                        <span>{step.title}</span>
                      </button>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="pub-panel-block pub-parts-block">
                <span className="pub-panel-label">STAGED COMPONENTS</span>
                <div className="pub-parts-mini">
                  {PARTS_LIST.map((part) => {
                    const Icon = part.icon;
                    return (
                      <div key={part.name} className="pub-part-chip">
                        <Icon size={15} aria-hidden="true" />
                        <div>
                          <strong>{part.name}</strong>
                          <span>{part.spec}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <Link href="/catalog" className="pub-btn-primary pub-workshop-cta">
                Explore the Labs <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </aside>
          </div>
        </div>
      </div>
    </section>
  );
}

