"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  Award,
  Bell,
  BookOpen,
  Boxes,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  FlaskConical,
  Home,
  Layers,
  LogIn,
  Menu,
  Search,
  Settings,
  Users,
  X,
} from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { api, session } from "../api";
import { BosoqLogo } from "./bosoq-logo";

export const brand = process.env.NEXT_PUBLIC_BRAND_NAME || "BOSOQ";

function initials(name?: string) {
  if (!name) return "BS";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2)
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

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

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname(),
    router = useRouter(),
    cache = useQueryClient();
  const { data } = useQuery({ queryKey: ["session"], queryFn: session });
  const previewUser = useLoggedInPreview();

  const user =
    data?.user ||
    (previewUser
      ? { id: "preview", name: "Bhaumik Sharma", role: "student" as const }
      : null);

  const [navOpen, setNavOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [logoutError, setLogoutError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);

  const privateRole = user && user.role !== "student";
  const isLoggedIn = Boolean(user);
  const isPublicLanding = path === "/" && !isLoggedIn;
  const isStandaloneAuth =
    path === "/login" || path === "/activate" || path === "/signup";
  const isChromeHidden = isPublicLanding || isStandaloneAuth;

  const primaryNav = privateRole
    ? [
        { name: "Dashboard", href: "/studio", icon: Home },
        { name: "Learn", href: "/catalog", icon: BookOpen },
        ...(user?.role === "founder"
          ? [
              {
                name: "Institutions",
                href: "/studio#institutions",
                icon: Building2,
              },
              { name: "Authoring", href: "/studio#author", icon: Boxes },
            ]
          : [
              {
                name: "Organization",
                href: "/studio#organization",
                icon: Building2,
              },
              {
                name: "Cohort Outcomes",
                href: "/studio#outcomes",
                icon: Activity,
              },
            ]),
        ...(user?.role === "teacher"
          ? [{ name: "Projects", href: "/submissions", icon: ClipboardCheck }]
          : []),
      ]
    : [
        { name: "Dashboard", href: "/", icon: Home },
        { name: "Learn", href: user ? "/learn/1" : "/catalog", icon: BookOpen },
        {
          name: "Labs",
          href: user ? "/lab" : "/catalog#workshop",
          icon: FlaskConical,
        },
        {
          name: "Projects",
          href: user ? "/submissions" : "/catalog#chapter-01",
          icon: Layers,
        },
        { name: "Community", href: "/catalog", icon: Users },
      ];

  const secondaryNav = !privateRole
    ? [
        {
          name: "Certificates",
          href: user ? "/submissions" : "/catalog",
          icon: Award,
          key: "certificates",
        },
      ]
    : [];

  const allNav = [...primaryNav, ...secondaryNav];

  useEffect(() => {
    if (isChromeHidden) return;
    function open(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        dialog.current?.showModal();
      }
      if (event.key === "Escape") {
        setAccountOpen(false);
        setNotifOpen(false);
      }
    }
    function onOutside(event: MouseEvent) {
      if (
        actionsRef.current &&
        !actionsRef.current.contains(event.target as Node)
      ) {
        setAccountOpen(false);
        setNotifOpen(false);
      }
    }
    window.addEventListener("keydown", open);
    document.addEventListener("mousedown", onOutside);
    return () => {
      window.removeEventListener("keydown", open);
      document.removeEventListener("mousedown", onOutside);
    };
  }, [isChromeHidden]);

  // Logged-out visitors on "/" and standalone auth routes (/login, /signup, /activate) render without workspace sidebar/header chrome.
  if (isChromeHidden) {
    return <>{children}</>;
  }

  const navList = allNav.filter((n) =>
    n.name.toLowerCase().includes(search.toLowerCase()),
  );

  async function logout() {
    if (previewUser) {
      setAccountOpen(false);
      router.replace("/");
      return;
    }
    await api("logout/", "POST");
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (key?.startsWith("practicx:draft:")) localStorage.removeItem(key);
    }
    cache.clear();
    setAccountOpen(false);
    router.replace("/");
    router.refresh();
  }

  return (
    <div className={"shell " + (isLoggedIn ? "shell-bosoq" : "")}>
      {navOpen && (
        <button
          className="nav-shade"
          aria-label="Close navigation"
          onClick={() => setNavOpen(false)}
        />
      )}
      <aside className={"sidebar " + (navOpen ? "sidebar-open" : "")}>
        <Link
          href={previewUser ? "/?preview=logged-in" : "/"}
          className="brand bosoq-brand"
          onClick={() => setNavOpen(false)}
        >
          <BosoqLogo height={24} />
        </Link>
        <nav aria-label="Workspace" className="sidebar-nav">
          {primaryNav.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? path === "/"
                : path.startsWith(item.href.split("#")[0]);
            return (
              <Link
                key={item.href + item.name}
                href={item.href}
                className={active ? "nav-link selected" : "nav-link"}
                onClick={() => setNavOpen(false)}
                aria-current={active ? "page" : undefined}
              >
                <Icon size={18} strokeWidth={active ? 2.25 : 1.85} />
                <span>{item.name}</span>
              </Link>
            );
          })}
          {secondaryNav.length > 0 && <div className="sidebar-divider" />}
          {secondaryNav.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.key}
                href={item.href}
                className="nav-link"
                onClick={() => setNavOpen(false)}
              >
                <Icon size={18} strokeWidth={1.85} />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>
        <div className="sidebar-bottom">
          <Link
            href={user ? "/lab" : "/login?next=/lab"}
            className="sidebar-promo-card"
            onClick={() => setNavOpen(false)}
          >
            <Image
              src="/images/promo-arm.jpg"
              alt="Articulated robotic arm"
              fill
              className="promo-bg-img"
              unoptimized
            />
            <div className="promo-scrim" aria-hidden="true" />
            <div className="promo-copy">
              <div>
                <strong>Build. Code. Test.</strong>
                <span>Hands-on robotics in your browser.</span>
              </div>
              <span className="promo-arrow" aria-hidden="true">
                <ChevronRight size={15} />
              </span>
            </div>
          </Link>
          {user && (
            <Link
              href="/settings"
              className="sidebar-profile-card"
              onClick={() => setNavOpen(false)}
            >
              <span className="avatar bosoq-avatar-sm">
                {initials(user.name)}
              </span>
              <div className="sidebar-profile-meta">
                <strong>{user.name}</strong>
                <span>{user.role} workspace</span>
              </div>
              <Settings size={15} className="sidebar-profile-icon" aria-hidden="true" />
            </Link>
          )}
        </div>
      </aside>
      <div className="page-column">
        <header className="topbar">
          <div className="topbar-left">
            <button
              aria-label="Open navigation"
              className="icon-button nav-toggle"
              onClick={() => setNavOpen(true)}
            >
              <Menu size={22} />
            </button>
            <Link
              href={previewUser ? "/?preview=logged-in" : "/"}
              className="mobile-brand-logo"
              aria-label="BOSOQ home"
            >
              <BosoqLogo height={20} />
            </Link>
          </div>
          <button
            className="search-trigger bosoq-search"
            onClick={() => dialog.current?.showModal()}
          >
            <Search size={16} />
            <span>Search for labs, topics, or projects...</span>
            <kbd>Ctrl K</kbd>
          </button>
          <div className="top-actions" ref={actionsRef}>
            {user && (
              <div className="notif-wrap">
                <button
                  type="button"
                  className="icon-button notif-btn"
                  aria-label="Notifications"
                  aria-expanded={notifOpen}
                  aria-haspopup="menu"
                  onClick={() => {
                    setNotifOpen((o) => !o);
                    setAccountOpen(false);
                  }}
                >
                  <Bell size={19} />
                  <span className="notif-dot" aria-hidden="true" />
                </button>
                {notifOpen && (
                  <div className="notif-menu" role="menu" aria-label="Workspace notifications">
                    <div className="notif-menu-head">
                      <strong>Notifications</strong>
                      <span>Live status</span>
                    </div>
                    <Link
                      href="/lab"
                      role="menuitem"
                      className="notif-item"
                      onClick={() => setNotifOpen(false)}
                    >
                      <FlaskConical size={16} className="notif-item-icon" />
                      <div>
                        <strong>Chapter 01 Lab Active</strong>
                        <span>Resume wiring and run deterministic verification.</span>
                      </div>
                    </Link>
                    <Link
                      href="/submissions"
                      role="menuitem"
                      className="notif-item"
                      onClick={() => setNotifOpen(false)}
                    >
                      <CheckCircle2 size={16} className="notif-item-icon" />
                      <div>
                        <strong>Submissions &amp; Feedback</strong>
                        <span>Review your verified experiment attempts.</span>
                      </div>
                    </Link>
                  </div>
                )}
              </div>
            )}
            {user ? (
              <div className="account">
                <button
                  className="account-trigger"
                  onClick={() => {
                    setAccountOpen((o) => !o);
                    setNotifOpen(false);
                  }}
                  aria-expanded={accountOpen}
                  aria-haspopup="menu"
                  aria-label="Account menu"
                >
                  <span className="avatar bosoq-avatar">
                    {initials(user.name)}
                  </span>
                  <ChevronDown size={15} />
                </button>
                {accountOpen && (
                  <div className="account-menu" role="menu">
                    <div className="account-menu-head">
                      <strong>{user.name}</strong>
                      <small>{user.role}</small>
                    </div>
                    <Link
                      href="/settings"
                      role="menuitem"
                      onClick={() => setAccountOpen(false)}
                    >
                      Profile settings
                    </Link>
                    <Link
                      href="/privacy"
                      role="menuitem"
                      onClick={() => setAccountOpen(false)}
                    >
                      Help &amp; privacy
                    </Link>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() =>
                        void logout().catch((e: Error) =>
                          setLogoutError(e.message),
                        )
                      }
                    >
                      Sign out
                    </button>
                    {logoutError && <span role="alert">{logoutError}</span>}
                  </div>
                )}
              </div>
            ) : (
              <Link href="/login" className="button sign-in">
                <LogIn size={16} /> Sign in
              </Link>
            )}
          </div>
        </header>
        <main id="content" className={path === "/lab" ? "lab-main" : "main"}>
          {children}
        </main>
      </div>
      <dialog
        ref={dialog}
        className="search-dialog"
        onClose={() => setSearch("")}
      >
        <div className="search-entry">
          <Search size={20} />
          <input
            aria-label="Search workspace destinations"
            placeholder="Search for labs, topics, or projects…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button
            className="icon-button"
            aria-label="Close search"
            onClick={() => dialog.current?.close()}
          >
            <X size={18} />
          </button>
        </div>
        {navList.length ? (
          navList.map((n) => (
            <Link
              key={n.href + n.name}
              href={n.href}
              onClick={() => dialog.current?.close()}
            >
              <n.icon size={18} /> {n.name}
            </Link>
          ))
        ) : (
          <p>No matching destinations.</p>
        )}
      </dialog>
    </div>
  );
}
