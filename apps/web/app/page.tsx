import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  BookOpen,
  Boxes,
  Clock3,
  FlaskConical,
  Layers3,
  Terminal,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { HomeActions } from "./components/home-actions";
import { StudentProgress } from "./components/student-progress";

export default function Home() {
  return (
    <>
      <section className="welcome">
        <div className="eyebrow">
          <span></span> UNIVERSITY ROBOTICS STUDIO
        </div>
        <h1>Robotics Engineering</h1>
        <p>Learn the theory. Commission virtual systems. Verify what works.</p>
      </section>
      <section className="hero">
        <div className="hero-text">
          <div className="hero-tag">
            <FlaskConical size={15} /> FEATURED WORKSHOP
          </div>
          <h2>
            Commission an
            <br className="desktop-break" /> industrial sorting cell.
          </h2>
          <p>
            Wire the sensors, configure a two-joint arm, and sort parts on a
            conveyor using simulated industrial controls.
          </p>
          <div className="hero-actions">
            <HomeActions />
            <Link href="/catalog#chapter-01" className="hero-secondary">
              View curriculum <ArrowDownRight size={17} />
            </Link>
          </div>
        </div>
        <div className="hero-art">
          <Image
            src="/art/workcell.svg"
            alt="Amber two-joint arm, conveyor and receiving bins on an industrial workcell"
            width={700}
            height={390}
            priority
            unoptimized
          />
        </div>
        <div className="hero-caption">
          <i /> CELL 01 <span>·</span> SCARA / TOP-DOWN MODEL
        </div>
      </section>
      <section aria-label="Course scope" className="facts">
        <div>
          <span className="fact-icon indigo">
            <Layers3 size={21} />
          </span>
          <span>
            <strong>15 chapters</strong>
            <small>Sequential robotics curriculum</small>
          </span>
        </div>
        <div>
          <span className="fact-icon teal">
            <FlaskConical size={21} />
          </span>
          <span>
            <strong>1 active workshop</strong>
            <small>Industrial cell commissioning</small>
          </span>
        </div>
        <div>
          <span className="fact-icon amber">
            <Clock3 size={21} />
          </span>
          <span>
            <strong>90–120 minutes</strong>
            <small>Chapter 01 guided study</small>
          </span>
        </div>
      </section>
      <section id="chapter-01" className="section-block">
        <div className="section-heading">
          <div>
            <div className="eyebrow">COURSE PATH</div>
            <h2>Start with the fundamentals</h2>
          </div>
          <Link href="/catalog" className="text-link">
            All 15 chapters <ArrowUpRight size={16} />
          </Link>
        </div>
        <section className="featured panel">
          <div className="chapter-index">01</div>
          <div className="featured-content">
            <div className="pill teal">Available</div>
            <h3>Robotics Fundamentals & Architecture</h3>
            <p>
              Trace the signal from sensor to actuator, then verify a complete
              sorting cycle.
            </p>
            <div className="inline-meta">
              <span>
                <BookOpen size={15} /> Lesson & knowledge checks
              </span>
              <span>
                <Terminal size={15} /> Guided lab
              </span>
              <span>
                <Activity size={15} /> Verified assessment
              </span>
            </div>
          </div>
          <HomeActions compact />
        </section>
      </section>
      <StudentProgress />
      <section className="section-block" id="tour">
        <div className="section-heading">
          <div>
            <div className="eyebrow">FOR INSTITUTIONS</div>
            <h2>From concept to commissioning</h2>
          </div>
        </div>
        <div className="panel tour">
          <div>
            <BookOpen />
            <h3>Learn</h3>
            <p>
              Work through original lessons, engineering diagrams and worked
              calculations.
            </p>
          </div>
          <div>
            <Boxes />
            <h3>Experiment</h3>
            <p>Assemble a cell, inspect signals and compare repeatable runs.</p>
          </div>
          <div>
            <Clipboard />
            <h3>Assess</h3>
            <p>
              Submit an experiment for deterministic replay and instructor
              feedback.
            </p>
          </div>
        </div>
        <Link className="button outline-btn lower-action" href="/request-demo">
          Request an institution demo
        </Link>
      </section>
    </>
  );
}
function Clipboard() {
  return <Activity aria-hidden="true" />;
}
