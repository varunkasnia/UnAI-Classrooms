"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  Atom,
  BookOpen,
  Boxes,
  Building2,
  ChevronDown,
  ClipboardCheck,
  Command,
  FlaskConical,
  LayoutDashboard,
  LifeBuoy,
  LogIn,
  Menu,
  Search,
  Settings,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { api, session } from "../api";

export const brand = process.env.NEXT_PUBLIC_BRAND_NAME || "PracticX";

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname(),
    router = useRouter(),
    cache = useQueryClient();
  const { data } = useQuery({ queryKey: ["session"], queryFn: session });
  const user = data?.user;
  const [navOpen, setNavOpen] = useState(false),
    [account, setAccount] = useState(false),
    [search, setSearch] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const privateRole = user && user.role !== "student";
  const nav = [
    {
      name: privateRole ? "Dashboard" : "Overview",
      href: privateRole ? "/studio" : "/",
      icon: LayoutDashboard,
    },
    {
      name: privateRole ? "Curriculum preview" : "Course catalogue",
      href: "/catalog",
      icon: BookOpen,
    },
    ...(user?.role === "founder"
      ? [
          {
            name: "Institution management",
            href: "/studio#institutions",
            icon: Building2,
          },
          { name: "Course authoring", href: "/studio#author", icon: Boxes },
        ]
      : []),
    ...(user?.role === "dean" || user?.role === "teacher"
      ? [
          {
            name: "Institution workspace",
            href: "/studio#organization",
            icon: Building2,
          },
          { name: "Cohort outcomes", href: "/studio#outcomes", icon: Activity },
        ]
      : []),
    ...(!privateRole
      ? [
          {
            name: "Virtual workshop",
            href: user ? "/lab" : "/catalog#workshop",
            icon: FlaskConical,
          },
        ]
      : []),
    ...(user?.role === "student" || user?.role === "teacher"
      ? [{ name: "Submissions", href: "/submissions", icon: ClipboardCheck }]
      : []),
  ];
  useEffect(() => {
    function open(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        dialog.current?.showModal();
      }
    }
    window.addEventListener("keydown", open);
    return () => window.removeEventListener("keydown", open);
  }, []);
  const navList = nav.filter((n) =>
    n.name.toLowerCase().includes(search.toLowerCase()),
  );
  async function logout() {
    await api("logout/", "POST");
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (key?.startsWith("practicx:draft:")) localStorage.removeItem(key);
    }
    cache.clear();
    setAccount(false);
    router.replace("/");
    router.refresh();
  }
  const [logoutError, setLogoutError] = useState("");
  return (
    <div className="shell">
      {navOpen && (
        <button
          className="nav-shade"
          aria-label="Close navigation"
          onClick={() => setNavOpen(false)}
        />
      )}
      <aside className={"sidebar " + (navOpen ? "sidebar-open" : "")}>
        <Link href="/" className="brand" onClick={() => setNavOpen(false)}>
          <span className="brand-symbol">
            <Atom size={25} strokeWidth={1.95} />
          </span>
          <span>
            {brand}
            <small>ENGINEERING STUDIO</small>
          </span>
        </Link>
        <div className="sidebar-divider" />
        <div className="sidebar-caption">WORKSPACE</div>
        <nav aria-label="Workspace">
          {nav.map(({ name, href, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={path === href ? "nav-link selected" : "nav-link"}
              onClick={() => setNavOpen(false)}
              aria-current={path === href ? "page" : undefined}
            >
              <Icon size={19} />
              <span>{name}</span>
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <Link
            href="/privacy"
            className="nav-link"
            onClick={() => setNavOpen(false)}
          >
            <LifeBuoy size={19} /> Help & privacy
          </Link>
          {user && (
            <Link
              href="/settings"
              className="nav-link"
              onClick={() => setNavOpen(false)}
            >
              <Settings size={19} /> Settings
            </Link>
          )}
          <div className="sidebar-footer">
            <div className="status-dot" />
            <span>Robotics Engineering</span>
            <span className="studio-tag">MVP</span>
          </div>
        </div>
      </aside>
      <div className="page-column">
        <header className="topbar">
          <button
            aria-label="Open navigation"
            className="icon-button nav-toggle"
            onClick={() => setNavOpen(true)}
          >
            <Menu size={22} />
          </button>
          <div className="crumb">
            <span>Workspace</span>
            <b>/</b>
            <strong>
              {path === "/"
                ? "Overview"
                : path.startsWith("/learn")
                  ? "Chapter"
                  : path === "/lab"
                    ? "Virtual workshop"
                    : path === "/studio"
                      ? "Dashboard"
                      : path.split("/")[1].replaceAll("-", " ")}
            </strong>
          </div>
          <div className="top-actions">
            <button
              className="search-trigger"
              onClick={() => dialog.current?.showModal()}
            >
              <Search size={16} />
              <span>Search workspace</span>
              <kbd>
                <Command size={11} /> K
              </kbd>
            </button>
            {user ? (
              <div className="account">
                <button
                  className="account-trigger"
                  onClick={() => setAccount(!account)}
                  aria-expanded={account}
                >
                  <span className="avatar">
                    {(user.name || "U").slice(0, 1)}
                  </span>
                  <span className="account-label">{user.name}</span>
                  <ChevronDown size={15} />
                </button>
                {account && (
                  <div className="account-menu">
                    <Link href="/settings" onClick={() => setAccount(false)}>
                      Profile settings
                    </Link>
                    <button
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
            placeholder="Find a page…"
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
              key={n.href}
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
