"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { BosoqLogo } from "../bosoq-logo";

const NAV_LINKS = [
  { label: "Learn", href: "#how-it-works" },
  { label: "Labs", href: "/catalog" },
  { label: "Projects", href: "#projects" },
  { label: "Community", href: "#why-bosoq" },
  { label: "Pricing", href: "/request-demo" },
] as const;

export function PublicHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="pub-header">
      <div className="pub-container pub-header-inner">
        <Link href="/" className="pub-brand" aria-label="BOSOQ home">
          <BosoqLogo height={24} />
        </Link>

        <nav className="pub-nav" aria-label="Primary navigation">
          {NAV_LINKS.map((item) =>
            item.href.startsWith("#") ? (
              <a key={item.label} href={item.href} className="pub-nav-link">
                {item.label}
              </a>
            ) : (
              <Link key={item.label} href={item.href} className="pub-nav-link">
                {item.label}
              </Link>
            ),
          )}
        </nav>

        <div className="pub-header-actions">
          <Link href="/login" className="pub-login-link">
            Log in
          </Link>
          <Link href="/signup" className="pub-btn-primary pub-btn-sm">
            Get Started
          </Link>
        </div>

        <button
          type="button"
          className="pub-mobile-toggle"
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((v) => !v)}
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {mobileOpen && (
        <div className="pub-mobile-drawer" role="dialog" aria-label="Mobile navigation">
          <nav className="pub-mobile-nav">
            {NAV_LINKS.map((item) =>
              item.href.startsWith("#") ? (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                >
                  {item.label}
                </a>
              ) : (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                >
                  {item.label}
                </Link>
              ),
            )}
          </nav>
          <div className="pub-mobile-ctas">
            <Link
              href="/login"
              className="pub-btn-outline"
              onClick={() => setMobileOpen(false)}
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="pub-btn-primary"
              onClick={() => setMobileOpen(false)}
            >
              Get Started
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

