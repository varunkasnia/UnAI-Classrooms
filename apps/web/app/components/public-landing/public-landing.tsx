import {
  ArrowRight,
  Check,
  Compass,
  Cpu,
  Layers,
  Wrench,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { BosoqLogo } from "../bosoq-logo";
import { PublicHeader } from "./public-header";
import { WorkshopPreview } from "./workshop-preview";

const MACHINES = [
  {
    title: "Arduino Rover",
    line1: "Four-wheel robot",
    line2: "Motors, sensors and controllers",
    image: "/images/lab-rover.jpg",
    alt: "Four-wheel Arduino educational rover with ultrasonic sensors",
    href: "/catalog#chapter-01",
  },
  {
    title: "Robotic Arm",
    line1: "Servo motors",
    line2: "Mechanical assembly and pick-and-place",
    image: "/images/lab-arm.jpg",
    alt: "Articulated six-DOF desktop robotic arm with gripper",
    href: "/catalog#chapter-02",
  },
  {
    title: "Quadruped Robot",
    line1: "Four-legged movement",
    line2: "Balance and locomotion",
    image: "/images/lab-quadruped.jpg",
    alt: "Four-legged quadruped robotics platform",
    href: "/catalog#chapter-05",
  },
  {
    title: "Autonomous Drone",
    line1: "Propellers",
    line2: "Flight control and stabilization",
    image: "/images/lab-drone.jpg",
    alt: "Autonomous educational quadcopter drone",
    href: "/catalog#chapter-12",
  },
] as const;

const JOURNEY_STEPS = [
  {
    step: "STEP 01",
    title: "Understand",
    body: "Learn what each component does and why it is used.",
  },
  {
    step: "STEP 02",
    title: "Assemble",
    body: "Position components and connect mechanical parts in 3D.",
  },
  {
    step: "STEP 03",
    title: "Program",
    body: "Write code and control your robot.",
  },
  {
    step: "STEP 04",
    title: "Test",
    body: "Run simulations, identify problems and improve your build.",
  },
] as const;

const LEARNING_PATHS = [
  {
    level: "BEGINNER",
    tone: "green",
    title: "Robotics Foundations",
    scope: "Chapter 01 live · Foundation sequence",
    image: "/images/lab-rover.jpg",
    alt: "Robotics Foundations Arduino rover preview",
    topics: [
      "Introduction to robotics",
      "Electronic components",
      "Arduino fundamentals",
      "Basic movement",
    ],
  },
  {
    level: "INTERMEDIATE",
    tone: "purple",
    title: "Build & Control",
    scope: "Structured curriculum · Planned labs",
    image: "/images/lab-arm.jpg",
    alt: "Build and Control robotic arm preview",
    topics: [
      "Sensors",
      "Motor control",
      "Robotic arms",
      "Circuit integration",
    ],
  },
  {
    level: "ADVANCED",
    tone: "blue",
    title: "Autonomous Systems",
    scope: "Upper-level track · Planned labs",
    image: "/images/lab-quadruped.jpg",
    alt: "Autonomous Systems quadruped robot preview",
    topics: [
      "Autonomous navigation",
      "Advanced robotics",
      "Control systems",
      "Complex simulations",
    ],
  },
] as const;

const SAMPLE_PROJECTS = [
  {
    title: "Obstacle Avoiding Rover",
    meta: "Ultrasonic sensing · Differential drive",
    image: "/images/lab-rover.jpg",
    alt: "Obstacle Avoiding Rover sample build",
  },
  {
    title: "Line Following Robot",
    meta: "IR sensor array · Closed-loop steering",
    image: "/images/public-line-follower.jpg",
    alt: "Line Following Robot sample build",
  },
  {
    title: "Robotic Pick and Place",
    meta: "Two-joint kinematics · Gripper timing",
    image: "/images/lab-arm.jpg",
    alt: "Robotic Pick and Place arm sample build",
  },
  {
    title: "Smart Surveillance Rover",
    meta: "Tracked chassis · Pan-tilt stereo optics",
    image: "/images/public-surveillance-rover.jpg",
    alt: "Smart Surveillance Rover sample build",
  },
  {
    title: "Quadruped Walker",
    meta: "Servo gait sequencing · Stability",
    image: "/images/lab-quadruped.jpg",
    alt: "Quadruped Walker sample build",
  },
  {
    title: "Mini Autonomous Drone",
    meta: "Quadrotor thrust · Attitude hold",
    image: "/images/lab-drone.jpg",
    alt: "Mini Autonomous Drone sample build",
  },
] as const;

const DIFFERENTIATORS = [
  {
    num: "01",
    title: "Learn through building.",
    body: "Every concept leads directly into an engineering build where you place parts, wire signals, and verify motion.",
  },
  {
    num: "02",
    title: "Experiment without expensive physical equipment.",
    body: "Test motors, sensors, and controller architectures in your browser before committing to lab hardware.",
  },
  {
    num: "03",
    title: "See how circuits and mechanical systems work together.",
    body: "Connect electrical schematics, mechanical geometry, and actuator loads inside one unified model.",
  },
  {
    num: "04",
    title: "Write code and observe the results.",
    body: "Tune setpoints and control logic, then inspect deterministic telemetry and physical responses immediately.",
  },
  {
    num: "05",
    title: "Progress from fundamental concepts to complete robots.",
    body: "Move step by step from single-loop circuit fundamentals to multi-axis arms and autonomous vehicles.",
  },
] as const;

export function PublicLanding() {
  return (
    <div className="pub-page">
      <PublicHeader />

      <main id="content">
        {/* 4. Hero Section */}
        <section className="pub-hero">
          <div className="pub-container pub-hero-grid">
            <div className="pub-hero-copy">
              <span className="pub-eyebrow">INTERACTIVE ROBOTICS LEARNING</span>
              <h1>
                Learn Robotics
                <br />
                by <span className="pub-accent-word">Building</span>, Not
                <br />
                Just Watching.
              </h1>
              <p className="pub-hero-desc">
                From your first circuit to your first autonomous robot. Learn by
                assembling, programming and experimenting in an interactive 3D
                workspace.
              </p>
              <div className="pub-hero-actions">
                <Link href="/signup" className="pub-btn-primary">
                  Start Learning Free <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <Link href="/catalog" className="pub-btn-outline">
                  Explore Labs
                </Link>
              </div>
              <ul className="pub-hero-facts">
                <li>
                  <Wrench size={15} aria-hidden="true" />
                  <span>Hands-on interactive labs</span>
                </li>
                <li>
                  <Layers size={15} aria-hidden="true" />
                  <span>3D assembly and simulation</span>
                </li>
                <li>
                  <Compass size={15} aria-hidden="true" />
                  <span>Beginner to advanced learning paths</span>
                </li>
              </ul>
            </div>

            <div className="pub-hero-visual">
              <div className="pub-hero-frame">
                <Image
                  src="/images/public-hero-rover.jpg"
                  alt="Engineered four-wheel robotics rover with white aluminum chassis, black rubber wheels, motors, and ultrasonic sensors"
                  width={900}
                  height={720}
                  priority
                  className="pub-hero-rover-img"
                  unoptimized
                />
              </div>
            </div>
          </div>
        </section>

        {/* 5. Robotics Showcase Section */}
        <section id="machines" className="pub-section">
          <div className="pub-container">
            <div className="pub-section-head pub-head-split">
              <div>
                <span className="pub-eyebrow">HARDWARE PLATFORMS</span>
                <h2>Meet the machines you&apos;ll build.</h2>
                <p>
                  Start with simple mechanisms. Work your way towards complex
                  robotic systems.
                </p>
              </div>
              <Link href="/catalog" className="pub-text-arrow">
                View full curriculum <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>

            <div className="pub-machines-grid">
              {MACHINES.map((m) => (
                <Link key={m.title} href={m.href} className="pub-machine-card">
                  <div className="pub-machine-media">
                    <Image
                      src={m.image}
                      alt={m.alt}
                      width={520}
                      height={380}
                      loading="eager"
                      unoptimized
                    />
                  </div>
                  <div className="pub-machine-body">
                    <h3>{m.title}</h3>
                    <p>{m.line1}</p>
                    <span>{m.line2}</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* 6. Interactive Labs Preview */}
        <WorkshopPreview />

        {/* 7. How Learning Works */}
        <section id="how-it-works" className="pub-section">
          <div className="pub-container">
            <div className="pub-section-head">
              <span className="pub-eyebrow">LEARNING FLOW</span>
              <h2>From components to working robots.</h2>
              <p>
                A repeatable engineering cycle built into every BOSOQ lab.
              </p>
            </div>

            <ol className="pub-journey-grid">
              {JOURNEY_STEPS.map((item) => (
                <li key={item.step} className="pub-journey-card">
                  <span className="pub-journey-step">{item.step}</span>
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 8. Learning Paths */}
        <section id="paths" className="pub-section pub-section-tint">
          <div className="pub-container">
            <div className="pub-section-head pub-head-split">
              <div>
                <span className="pub-eyebrow">STRUCTURED PATHWAYS</span>
                <h2>Find your starting point.</h2>
                <p>
                  Progress from DC circuit fundamentals through multi-axis
                  actuators and autonomous navigation.
                </p>
              </div>
              <Link href="/catalog" className="pub-btn-outline">
                Explore Learning Paths{" "}
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>

            <div className="pub-paths-grid">
              {LEARNING_PATHS.map((path) => (
                <article key={path.title} className="pub-path-card">
                  <div className="pub-path-media">
                    <Image
                      src={path.image}
                      alt={path.alt}
                      width={520}
                      height={300}
                      loading="eager"
                      unoptimized
                    />
                  </div>
                  <div className="pub-path-content">
                    <div className="pub-path-top">
                      <span className={`pub-level-pill tone-${path.tone}`}>
                        {path.level}
                      </span>
                      <span className="pub-path-scope">{path.scope}</span>
                    </div>
                    <h3>{path.title}</h3>
                    <ul className="pub-path-topics">
                      {path.topics.map((topic) => (
                        <li key={topic}>
                          <Check size={14} aria-hidden="true" />
                          <span>{topic}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 9. Student Project Gallery */}
        <section id="projects" className="pub-section">
          <div className="pub-container">
            <div className="pub-section-head pub-head-split">
              <div>
                <span className="pub-eyebrow">SAMPLE SHOWCASE</span>
                <h2>Built by curious minds.</h2>
                <p>
                  Representative robotics builds spanning beginner rovers to
                  autonomous flight and locomotion.
                </p>
              </div>
              <Link href="/catalog" className="pub-text-arrow">
                Explore Labs <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>

            <div className="pub-gallery-grid">
              {SAMPLE_PROJECTS.map((project) => (
                <article key={project.title} className="pub-gallery-card">
                  <div className="pub-gallery-media">
                    <Image
                      src={project.image}
                      alt={project.alt}
                      width={520}
                      height={340}
                      loading="eager"
                      unoptimized
                    />
                  </div>
                  <div className="pub-gallery-meta">
                    <h3>{project.title}</h3>
                    <span>{project.meta}</span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 10. Why BOSOQ? */}
        <section id="why-bosoq" className="pub-section pub-section-tint">
          <div className="pub-container pub-why-grid">
            <div className="pub-why-lead">
              <span className="pub-eyebrow">WHY BOSOQ</span>
              <h2>Understand by doing.</h2>
              <p>
                Built for learners, educators and universities who want rigorous
                engineering intuition instead of passive video playlists.
              </p>
              <div className="pub-why-visual">
                <Image
                  src="/images/promo-arm.jpg"
                  alt="Precision robotic actuator and articulated arm mechanism"
                  width={620}
                  height={420}
                  loading="eager"
                  unoptimized
                />
              </div>
            </div>

            <ol className="pub-why-list">
              {DIFFERENTIATORS.map((item) => (
                <li key={item.num} className="pub-why-item">
                  <span className="pub-why-num">{item.num}</span>
                  <div>
                    <h3>{item.title}</h3>
                    <p>{item.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 11. Final CTA */}
        <section id="cta" className="pub-section">
          <div className="pub-container">
            <div className="pub-final-cta">
              <Image
                src="/images/public-cta-mechanism.jpg"
                alt="Precision robotic actuator assembly with planetary gears and wiring harness"
                fill
                loading="eager"
                className="pub-final-cta-bg"
                unoptimized
              />
              <div className="pub-final-cta-scrim" aria-hidden="true" />
              <div className="pub-final-cta-copy">
                <span className="pub-eyebrow pub-eyebrow-light">
                  <Cpu size={14} aria-hidden="true" /> START BUILDING TODAY
                </span>
                <h2>Your first robot starts here.</h2>
                <p>
                  Start with the fundamentals. Experiment with components. Build
                  something that moves.
                </p>
                <div className="pub-hero-actions">
                  <Link href="/signup" className="pub-btn-primary">
                    Create Free Account{" "}
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                  <Link href="/catalog" className="pub-btn-dark-ghost">
                    Explore Labs
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* 12. Footer */}
      <footer className="pub-footer">
        <div className="pub-container">
          <div className="pub-footer-grid">
            <div className="pub-footer-brand">
              <Link href="/" aria-label="BOSOQ home">
                <BosoqLogo height={22} />
              </Link>
              <p>
                Interactive robotics education. Assemble mechanisms, wire
                circuits, write code and simulate real machines in your browser.
              </p>
            </div>

            <div className="pub-footer-col">
              <strong>Product</strong>
              <a href="#how-it-works">Learn</a>
              <Link href="/catalog">Labs</Link>
              <a href="#projects">Projects</a>
              <a href="#paths">Learning Paths</a>
            </div>

            <div className="pub-footer-col">
              <strong>Platform</strong>
              <a href="#why-bosoq">Community</a>
              <Link href="/request-demo">Pricing</Link>
              <Link href="/catalog">Certificates</Link>
            </div>

            <div className="pub-footer-col">
              <strong>Company</strong>
              <a href="#why-bosoq">About</a>
              <Link href="/request-demo">Contact</Link>
              <Link href="/privacy">Privacy Policy</Link>
              <Link href="/privacy">Terms of Service</Link>
            </div>

            <div className="pub-footer-col">
              <strong>Social</strong>
              <a href="https://github.com" target="_blank" rel="noreferrer">
                GitHub
              </a>
              <a href="https://linkedin.com" target="_blank" rel="noreferrer">
                LinkedIn
              </a>
              <a href="https://instagram.com" target="_blank" rel="noreferrer">
                Instagram
              </a>
            </div>
          </div>

          <div className="pub-footer-bottom">
            <span>© {new Date().getFullYear()} BOSOQ. Interactive Robotics Learning.</span>
            <span>Built for curious engineers.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

