import { Link, NavLink, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "../context/useAuth";
import { module2NavLinks } from "../module2";

const linkClass = ({ isActive }) =>
  `block rounded-xl px-3 py-2 font-semibold no-underline transition-colors ${
    isActive ? "bg-forest text-white" : "text-ink hover:bg-forest-soft"
  }`;

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  function handleLogout() {
    logout();
    setMenuOpen(false);
    navigate("/");
  }

  return (
    <header className="site-header">
      <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <Link to="/" onClick={() => setMenuOpen(false)} className="brand-link flex items-center">
            <span className="font-display text-xl font-extrabold tracking-tight text-forest sm:text-2xl">Durniti<span className="text-[#247656]">Map</span></span>
          </Link>

          {user ? (
            <div className="flex items-center gap-3">
              <span className="max-w-40 truncate text-sm font-semibold text-forest sm:max-w-56" title={`Signed in as ${user.name}`}>
                Hi, {user.name}
              </span>
              <button
                type="button"
                className="inline-flex h-11 w-11 flex-col items-center justify-center gap-1.5 rounded-xl border border-forest/15 bg-white text-forest shadow-sm transition-colors hover:bg-forest-soft"
                aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
                aria-expanded={menuOpen}
                aria-controls="primary-navigation"
                onClick={() => setMenuOpen((open) => !open)}
              >
                <span className="h-0.5 w-5 bg-current" />
                <span className="h-0.5 w-5 bg-current" />
                <span className="h-0.5 w-5 bg-current" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 sm:gap-3">
              <Link to="/login" className="btn btn-light min-h-11 px-4 text-sm no-underline sm:px-5 sm:text-base">Log in</Link>
              <Link to="/register" className="btn btn-primary min-h-11 px-4 text-sm no-underline sm:px-5 sm:text-base">Register</Link>
            </div>
          )}
        </div>

        {user && menuOpen && (
          <nav
            id="primary-navigation"
            aria-label="Main navigation"
            className="primary-navigation mt-3 rounded-2xl border border-forest/10 bg-white/95 p-3 text-sm shadow-[0_14px_35px_rgba(20,48,38,0.12)] backdrop-blur-xl"
          >
            <div className="grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
                <NavLink to="/offices" onClick={() => setMenuOpen(false)} className={linkClass}>Offices</NavLink>
                <NavLink to="/community-reports" onClick={() => setMenuOpen(false)} className={linkClass}>Community reports</NavLink>
                {module2NavLinks
                  .filter((l) => !l.requires || (l.requires !== "admin" || user.role === "admin"))
                  .map((l) => (
                    <NavLink key={l.to} to={l.to} onClick={() => setMenuOpen(false)} className={linkClass}>{l.label}</NavLink>
                  ))}
                <NavLink to="/report/new" onClick={() => setMenuOpen(false)} className={linkClass}>Submit Report</NavLink>
                <NavLink to="/my-reports" onClick={() => setMenuOpen(false)} className={linkClass}>My Reports</NavLink>
                {user.role === "admin" && <NavLink to="/admin" onClick={() => setMenuOpen(false)} className={linkClass}>Admin</NavLink>}
                {user.role === "admin" && <NavLink to="/admin/reports" onClick={() => setMenuOpen(false)} className={linkClass}>Statistics</NavLink>}
                {user.role === "admin" && <NavLink to="/admin/report-review" onClick={() => setMenuOpen(false)} className={linkClass}>Moderation</NavLink>}
            </div>
            <div className="mt-3 flex items-center justify-between gap-3 border-t border-forest/10 pt-3">
              <span className="text-xs font-medium text-stone-500">Signed in as {user.name}</span>
              <button onClick={handleLogout} className="btn btn-light btn-sm">Log out</button>
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}