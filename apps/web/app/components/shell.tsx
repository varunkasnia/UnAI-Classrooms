"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BookOpen,
  ChevronDown,
  ChevronsUpDown,
  Compass,
  FlaskConical,
  FolderKanban,
  Headphones,
  LogIn,
  Menu,
  Moon,
  PanelLeft,
  Route,
  Search,
  Settings,
  Sun,
  UserCircle2,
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
import { BosoqEyesMark } from "./public-landing/brand-icons";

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
  const [collapsed, setCollapsed] = useState(false);
  const [dark, setDark] = useState(false);
  const [inlineSearchOpen, setInlineSearchOpen] = useState(false);
  const [navFilter, setNavFilter] = useState("");
  const [accountOpen, setAccountOpen] = useState(false);
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [logoutError, setLogoutError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const sidebarSearchRef = useRef<HTMLInputElement>(null);

  const privateRole = user && user.role !== "student";
  const isLoggedIn = Boolean(user);
  const isPublicLanding = path === "/" && !isLoggedIn;
  const isStandaloneAuth =
    path === "/login" || path === "/activate" || path === "/signup";
  const isChromeHidden = isPublicLanding || isStandaloneAuth;

  const withPreview = (href: string) =>
    previewUser && !href.includes("?") ? `${href}?preview=logged-in` : href;

  const profileHref = user ? withPreview("/profile") : "/login";

  const primaryNav: {
    name: string;
    description: string;
    href: string;
    icon: typeof Compass;
    badge?: string;
  }[] = [
    {
      name: "Explore",
      description: "Explore robotics topics, technologies and courses",
      href: privateRole ? "/studio" : withPreview("/"),
      icon: Compass,
      badge: "15",
    },
    {
      name: "Learning Paths",
      description: "Beginner, Intermediate, Advanced and Physical AI paths",
      href: withPreview("/catalog"),
      icon: Route,
    },
    {
      name: "Labs",
      description: "3D Builder, Circuit Lab, Coding Lab and Simulation Lab",
      href: user ? "/lab" : "/catalog#workshop",
      icon: FlaskConical,
    },
    {
      name: "Projects",
      description: "Guided builds, real-world robotics projects and showcases",
      href: user ? withPreview("/submissions") : "/catalog",
      icon: FolderKanban,
    },
    {
      name: "Community",
      description: "Discussions, shared builds, challenges and leaderboards",
      href: withPreview("/community"),
      icon: Users,
    },
  ];

  useEffect(() => {
    if (isChromeHidden) return;
    function open(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        dialog.current?.showModal();
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "l") {
        event.preventDefault();
        setInlineSearchOpen(true);
        setCollapsed(false);
        window.setTimeout(() => sidebarSearchRef.current?.focus(), 40);
      }
      if (event.key === "Escape") {
        setAccountOpen(false);
        setWorkspaceOpen(false);
        setInlineSearchOpen(false);
        setNavFilter("");
      }
    }
    window.addEventListener("keydown", open);
    return () => window.removeEventListener("keydown", open);
  }, [isChromeHidden]);

  // Logged-out visitors on "/" and standalone auth routes (/login, /signup, /activate) render without workspace sidebar/header chrome.
  if (isChromeHidden) {
    return <>{children}</>;
  }

  const visibleSidebarNav = navFilter.trim()
    ? primaryNav.filter(
        (n) =>
          n.name.toLowerCase().includes(navFilter.trim().toLowerCase()) ||
          n.description.toLowerCase().includes(navFilter.trim().toLowerCase()),
      )
    : primaryNav;

  const dialogNavList = [
    ...primaryNav,
    {
      name: "Profile",
      description: "Your BOSOQ builder profile, streak & telemetry",
      href: profileHref,
      icon: UserCircle2,
    },
    {
      name: "Course catalogue",
      description: "All 15 chapters of Robotics Engineering",
      href: "/catalog",
      icon: BookOpen,
    },
    ...(privateRole
      ? [
          {
            name: "Studio management",
            description: "Institution, cohort & grading studio",
            href: "/studio",
            icon: Settings,
          },
        ]
      : []),
  ].filter(
    (n) =>
      n.name.toLowerCase().includes(search.toLowerCase()) ||
      n.description.toLowerCase().includes(search.toLowerCase()),
  );

  async function logout() {
    if (previewUser) {
      setAccountOpen(false);
      setWorkspaceOpen(false);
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
    setWorkspaceOpen(false);
    router.replace("/");
    router.refresh();
  }

  return (
    <div
      className={
        "bui-shell" +
        (collapsed ? " is-collapsed" : "") +
        (dark ? " bui-dark" : "")
      }
    >
      {navOpen && (
        <button
          type="button"
          className="bui-nav-shade"
          aria-label="Close navigation"
          onClick={() => setNavOpen(false)}
        />
      )}

      {/* BoardUI Floating Rounded Sidebar */}
      <aside className={"bui-sidebar" + (navOpen ? " is-open" : "")}>
        {/* Top User Selector + Collapse Toggle */}
        <div className="bui-sb-top">
          {user ? (
            <div className="bui-sb-user-wrap">
              <button
                type="button"
                className={
                  "bui-sb-user-btn" + (path === "/profile" ? " is-profile-active" : "")
                }
                aria-expanded={accountOpen}
                onClick={() => {
                  setAccountOpen((o) => !o);
                  setWorkspaceOpen(false);
                }}
              >
                <span className="bui-sb-avatar">{initials(user.name)}</span>
                {!collapsed && (
                  <>
                    <span className="bui-sb-username">{user.name}</span>
                    <ChevronsUpDown
                      size={14}
                      className="bui-sb-chev"
                      aria-hidden="true"
                    />
                  </>
                )}
              </button>
              {accountOpen && (
                <div className="bui-sb-popover" role="menu">
                  <div className="bui-sb-pop-head">
                    <strong>{user.name}</strong>
                    <span>{user.role} account</span>
                  </div>
                  <Link
                    href={profileHref}
                    role="menuitem"
                    onClick={() => {
                      setAccountOpen(false);
                      setNavOpen(false);
                    }}
                  >
                    <UserCircle2 size={14} aria-hidden="true" />
                    <span>My Profile</span>
                  </Link>
                  <Link
                    href="/settings"
                    role="menuitem"
                    onClick={() => {
                      setAccountOpen(false);
                      setNavOpen(false);
                    }}
                  >
                    <Settings size={14} aria-hidden="true" />
                    <span>Account settings</span>
                  </Link>
                  <Link
                    href="/privacy"
                    role="menuitem"
                    onClick={() => {
                      setAccountOpen(false);
                      setNavOpen(false);
                    }}
                  >
                    <Headphones size={14} aria-hidden="true" />
                    <span>Support &amp; privacy</span>
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    className="is-danger"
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
            <Link href="/" className="bui-sb-brand" onClick={() => setNavOpen(false)}>
              <BosoqLogo height={20} />
            </Link>
          )}

          <button
            type="button"
            className="bui-sb-collapse-btn"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            onClick={() => {
              setCollapsed((c) => !c);
              setInlineSearchOpen(false);
            }}
          >
            <PanelLeft size={16} />
          </button>
        </div>

        {/* Inline Quick Search (expands right inside sidebar like BoardUI) */}
        {!collapsed ? (
          inlineSearchOpen ? (
            <div className="bui-sb-search is-editing">
              <Search size={15} aria-hidden="true" />
              <input
                ref={sidebarSearchRef}
                type="text"
                placeholder="Search navigation..."
                value={navFilter}
                onChange={(e) => setNavFilter(e.target.value)}
                aria-label="Filter navigation"
              />
              <button
                type="button"
                className="bui-sb-search-clear"
                aria-label="Clear navigation search"
                onClick={() => {
                  setNavFilter("");
                  setInlineSearchOpen(false);
                }}
              >
                <X size={13} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="bui-sb-search"
              onClick={() => {
                setInlineSearchOpen(true);
                window.setTimeout(() => sidebarSearchRef.current?.focus(), 30);
              }}
            >
              <Search size={15} aria-hidden="true" />
              <span>Quick Search</span>
              <kbd>⌘L</kbd>
            </button>
          )
        ) : (
          <button
            type="button"
            className="bui-sb-search is-icon-only"
            aria-label="Quick search"
            onClick={() => dialog.current?.showModal()}
          >
            <Search size={16} />
          </button>
        )}

        {/* Primary Navigation Links */}
        <nav aria-label="Workspace" className="bui-sb-nav">
          {visibleSidebarNav.map((item) => {
            const Icon = item.icon;
            const cleanHref = item.href.split("?")[0].split("#")[0];
            const active =
              cleanHref === "/"
                ? path === "/"
                : path === cleanHref ||
                  (cleanHref !== "/submissions" && path.startsWith(cleanHref));
            return (
              <Link
                key={item.name}
                href={item.href}
                className={"bui-sb-link" + (active ? " is-active" : "")}
                aria-current={active ? "page" : undefined}
                title={item.description}
                onClick={() => setNavOpen(false)}
              >
                <Icon size={17} strokeWidth={active ? 2.1 : 1.8} />
                {!collapsed && <span className="bui-sb-label">{item.name}</span>}
                {!collapsed && item.badge && (
                  <span className="bui-sb-badge">{item.badge}</span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Bottom Utility Stack: Theme Switcher + Workspace Switcher */}
        <div className="bui-sb-bottom">
          <div
            className="bui-theme-switch"
            role="group"
            aria-label="Color theme"
          >
            <button
              type="button"
              className={!dark ? "bui-theme-btn is-active" : "bui-theme-btn"}
              aria-label="Light theme"
              aria-pressed={!dark}
              onClick={() => setDark(false)}
            >
              <Sun size={15} />
            </button>
            <button
              type="button"
              className={dark ? "bui-theme-btn is-active" : "bui-theme-btn"}
              aria-label="Dark theme"
              aria-pressed={dark}
              onClick={() => setDark(true)}
            >
              <Moon size={15} />
            </button>
          </div>

          <div className="bui-ws-wrap">
            {user ? (
              <>
                <button
                  type="button"
                  className="bui-ws-card"
                  aria-expanded={workspaceOpen}
                  onClick={() => {
                    setWorkspaceOpen((o) => !o);
                    setAccountOpen(false);
                  }}
                >
                  <span className="bui-ws-icon" aria-hidden="true">
                    <BosoqEyesMark size={16} color="#ffffff" />
                  </span>
                  {!collapsed && (
                    <>
                      <div className="bui-ws-meta">
                        <strong>BOSOQ Lab</strong>
                        <span>{user.role}@bosoq.edu</span>
                      </div>
                      <ChevronDown
                        size={14}
                        className="bui-ws-chev"
                        aria-hidden="true"
                      />
                    </>
                  )}
                </button>
                {workspaceOpen && (
                  <div className="bui-sb-popover is-up" role="menu">
                    <Link
                      href={profileHref}
                      role="menuitem"
                      onClick={() => {
                        setWorkspaceOpen(false);
                        setNavOpen(false);
                      }}
                    >
                      My Profile
                    </Link>
                    <Link
                      href={withPreview("/catalog")}
                      role="menuitem"
                      onClick={() => {
                        setWorkspaceOpen(false);
                        setNavOpen(false);
                      }}
                    >
                      15-Chapter Roadmap
                    </Link>
                    <Link
                      href="/lab"
                      role="menuitem"
                      onClick={() => {
                        setWorkspaceOpen(false);
                        setNavOpen(false);
                      }}
                    >
                      Launch Ch. 01 Lab
                    </Link>
                    <Link
                      href="/settings"
                      role="menuitem"
                      onClick={() => {
                        setWorkspaceOpen(false);
                        setNavOpen(false);
                      }}
                    >
                      Settings
                    </Link>
                    <button
                      type="button"
                      role="menuitem"
                      className="is-danger"
                      onClick={() =>
                        void logout().catch((e: Error) =>
                          setLogoutError(e.message),
                        )
                      }
                    >
                      Sign out
                    </button>
                  </div>
                )}
              </>
            ) : (
              <Link href="/login" className="bui-ws-signin">
                <LogIn size={16} />
                {!collapsed && <span>Sign in</span>}
              </Link>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="bui-main-col">
        {/* Compact Mobile Header (hidden on desktop where BoardUI breadcrumbs sit inside main) */}
        <header className="bui-mobile-bar">
          <button
            type="button"
            className="bui-mob-menu-btn"
            aria-label="Open navigation"
            onClick={() => setNavOpen(true)}
          >
            <Menu size={20} />
          </button>
          <Link
            href={previewUser ? "/?preview=logged-in" : "/"}
            className="bui-mob-brand"
            aria-label="BOSOQ home"
          >
            <BosoqLogo height={20} />
          </Link>
          <button
            type="button"
            className="bui-mob-search-btn"
            aria-label="Search workspace"
            onClick={() => dialog.current?.showModal()}
          >
            <Search size={18} />
          </button>
        </header>

        <main
          id="content"
          className={path === "/lab" ? "lab-main" : "bui-main-content"}
        >
          {children}
        </main>
      </div>

      {/* Keyboard Ctrl+K Search Dialog (preserved for E2E parity) */}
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
            type="button"
            className="icon-button"
            aria-label="Close search"
            onClick={() => dialog.current?.close()}
          >
            <X size={18} />
          </button>
        </div>
        {dialogNavList.length ? (
          dialogNavList.map((n) => (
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
