import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Compass,
  Map,
  Heart,
  UserCircle,
  LogIn,
  Menu,
  Search,
  ChevronDown,
  Bell,
  X,
} from "lucide-react";
import { useState } from "react";

export default function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const nav = useNavigate();
  const token = localStorage.getItem("ethio_token");
  const [open, setOpen] = useState(false);

  const navItems = [
    { label: "Explore", to: "/explore" },
    { label: "Destinations", to: "/destinations" },
    { label: "Map", to: "/map" },
    { label: "Trips", to: "/trips" },
    { label: "Services", to: "/services" },
  ];

  return (
    <div className="app-shell">
      {/* Main Header */}
      <header className="nav">
        <div className="container nav-inner">
          {/* Logo: Far Left */}
          <Link
            to="/"
            className="logo"
            onClick={() => setOpen(false)}
            aria-label="EthioDawi360 Home"
          >
            <span className="logo-mark">✦</span>
            <span>
              Ethio<span>Dawi360</span>
            </span>
          </Link>

          {/* Desktop Navigation: Right Side */}
          <nav className="navlinks" aria-label="Main navigation">
            {navItems.map((item) => (
              <NavLink
                key={item.label}
                to={item.to}
                onClick={() => setOpen(false)}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Account Actions: Far Right */}
          <div className="nav-actions">
            <button
              type="button"
              className="icon-btn desktop-only"
              aria-label="Search destinations"
              title="Search"
              onClick={() => nav("/explore")}
            >
              <Search size={18} />
            </button>

            {token ? (
              <>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Notifications"
                  title="Notifications"
                  onClick={() => nav("/notifications")}
                >
                  <Bell size={18} />
                </button>

                <button
                  type="button"
                  className="profile-chip"
                  onClick={() => nav("/dashboard")}
                  aria-label="My account"
                >
                  <span className="avatar">B</span>
                  <span className="desktop-only">My account</span>
                  <ChevronDown size={15} />
                </button>
              </>
            ) : (
              <button
                type="button"
                className="btn primary nav-login"
                onClick={() => nav("/login")}
              >
                <LogIn size={17} />
                <span>Sign in</span>
              </button>
            )}

            {/* Mobile Menu Toggle */}
            <button
              type="button"
              className="icon-btn mobile-only"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              onClick={() => setOpen((previous) => !previous)}
            >
              {open ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {open && (
          <nav className="mobile-menu" aria-label="Mobile navigation">
            {navItems.map((item) => (
              <NavLink
                key={item.label}
                to={item.to}
                onClick={() => setOpen(false)}
              >
                {item.label}
              </NavLink>
            ))}

            {token ? (
              <NavLink
                to="/dashboard"
                onClick={() => setOpen(false)}
              >
                My account
              </NavLink>
            ) : (
              <NavLink
                to="/login"
                onClick={() => setOpen(false)}
              >
                Sign in
              </NavLink>
            )}
          </nav>
        )}
      </header>

      {/* Current Page */}
      <main>{children}</main>

      {/* Bottom Mobile Navigation */}
      <nav className="mobile-nav" aria-label="Quick navigation">
        <Link to="/">
          <Compass size={19} />
          <span>Home</span>
        </Link>

        <Link to="/explore">
          <Search size={19} />
          <span>Explore</span>
        </Link>

        <Link to="/map">
          <Map size={19} />
          <span>Map</span>
        </Link>

        <Link to="/trips">
          <Heart size={19} />
          <span>Trips</span>
        </Link>

        <Link to={token ? "/dashboard" : "/login"}>
          <UserCircle size={19} />
          <span>Account</span>
        </Link>
      </nav>
    </div>
  );
}