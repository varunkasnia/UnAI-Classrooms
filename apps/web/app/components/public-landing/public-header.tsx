"use client";

import { Menu, X } from "lucide-react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { BosoqLogo } from "../bosoq-logo";
import { GlossPillButton } from "./brand-icons";

const NAV_LINKS = [
  { label: "Product", href: "#features" },
  { label: "Learners", href: "#community" },
  { label: "Pricing", href: "#pricing" },
] as const;

export function PublicHeader() {
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const [showCta, setShowCta] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useMotionValueEvent(scrollY, "change", (latest) => {
    const nextScrolled = latest > 48;
    const heroCta = document.getElementById("hero-cta-row");
    const nextShowCta = heroCta
      ? heroCta.getBoundingClientRect().bottom <= 0
      : latest > 480;
    if (nextScrolled !== scrolled) setScrolled(nextScrolled);
    if (nextShowCta !== showCta) setShowCta(nextShowCta);
  });

  return (
    <header className="av-nav-outer">
      <motion.nav
        aria-label="Primary navigation"
        className={`av-nav-bar ${scrolled ? "is-scrolled" : ""}`}
        animate={{
          maxWidth: scrolled ? 820 : 1120,
          paddingLeft: scrolled ? 20 : 12,
          paddingRight: scrolled ? 10 : 12,
        }}
        transition={{
          duration: 0.36,
          ease: [0.22, 1, 0.36, 1],
        }}
      >
        <div className="av-nav-left">
          <Link href="/" className="av-nav-brand" aria-label="BOSOQ home">
            <BosoqLogo height={20} />
          </Link>

          <div className="av-nav-links">
            {NAV_LINKS.map((item) => (
              <a key={item.label} href={item.href} className="av-nav-link">
                {item.label}
              </a>
            ))}
          </div>
        </div>

        <div className="av-nav-right">
          <motion.div layout="position" transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}>
            <Link href="/login" className="av-nav-login">
              Log in
            </Link>
          </motion.div>

          <AnimatePresence initial={false}>
            {showCta && (
              <motion.div
                key="nav-cta"
                initial={{ opacity: 0, scale: 0.9, width: 0 }}
                animate={{ opacity: 1, scale: 1, width: "auto" }}
                exit={{ opacity: 0, scale: 0.9, width: 0 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                style={{ display: "flex", alignItems: "center", overflow: "visible" }}
              >
                <GlossPillButton href="/signup" size="sm">
                  Start for free
                </GlossPillButton>
              </motion.div>
            )}
          </AnimatePresence>

          <button
            type="button"
            className="av-nav-mobile-btn"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </motion.nav>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            key="mobile-drawer"
            className="av-mobile-drawer"
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            role="dialog"
            aria-label="Mobile navigation"
          >
            <div className="av-mobile-links">
              {NAV_LINKS.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                >
                  {item.label}
                </a>
              ))}
              <Link href="/catalog" onClick={() => setMobileOpen(false)}>
                Labs Catalogue
              </Link>
            </div>
            <div className="av-mobile-actions">
              <Link
                href="/login"
                className="av-soft-btn"
                onClick={() => setMobileOpen(false)}
              >
                Log in
              </Link>
              <GlossPillButton href="/signup">Start for free</GlossPillButton>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
