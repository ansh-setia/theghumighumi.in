import { useState, useEffect } from "react";
import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { useAuth } from "@/context/AuthContext";
import Logo from "./Logo";

export default function TopNav() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const scrollToSection = (e, targetId) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    if (location.pathname !== "/") {
      nav(`/#${targetId}`);
      setTimeout(() => {
        const el = document.getElementById(targetId);
        if (el) el.scrollIntoView({ behavior: "smooth" });
      }, 150);
    } else {
      const el = document.getElementById(targetId);
      if (el) el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const dashPath =
    user?.role === "admin" ? "/admin"
      : user?.role === "trek_leader" ? "/trek-leader"
        : user?.role === "student" ? "/student"
          : "/";

  return (
    <header
      data-testid="top-nav"
      className={`sticky top-0 z-50 transition-all duration-300 backdrop-blur-md border-b border-border/40 ${
        scrolled
          ? "bg-[#FAF7F2]/95 dark:bg-[#121E16]/95 shadow-xs text-foreground"
          : "bg-[#FAF7F2]/90 dark:bg-[#121E16]/90 text-foreground"
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 md:px-10 py-3.5 md:py-4 flex items-center justify-between gap-4 md:gap-6">
        
        {/* BRAND LOGO */}
        <Link to="/" data-testid="brand-logo" className="flex items-center group shrink-0">
          <span className="font-serif font-bold text-xl md:text-2xl tracking-tight text-[#0F281E] dark:text-[#F8F6F2] group-hover:text-[#C8A977] transition-colors">
            Ghumi Ghumi
          </span>
        </Link>

        {/* DESKTOP CENTER NAVIGATION LINKS */}
        <nav className="hidden md:flex items-center gap-6 lg:gap-8 text-sm font-medium">
          
          <NavLink
            data-testid="nav-trips"
            to="/trips"
            className={({ isActive }) =>
              isActive
                ? "text-[#0F281E] dark:text-[#F5C754] font-bold border-b-2 border-[#C8A977] pb-1 transition-all"
                : "text-foreground/70 dark:text-foreground/80 hover:text-[#0F281E] dark:hover:text-white pb-1 transition-all"
            }
          >
            Trips
          </NavLink>

          <NavLink
            data-testid="nav-parent"
            to="/parent-login"
            className={({ isActive }) =>
              isActive
                ? "text-[#0F281E] dark:text-[#F5C754] font-bold border-b-2 border-[#C8A977] pb-1 transition-all"
                : "text-foreground/70 dark:text-foreground/80 hover:text-[#0F281E] dark:hover:text-white pb-1 transition-all"
            }
          >
            For Parents
          </NavLink>

          <a
            href="/#how"
            onClick={(e) => scrollToSection(e, "how")}
            className="text-foreground/70 dark:text-foreground/80 hover:text-[#0F281E] dark:hover:text-white pb-1 transition-all cursor-pointer"
          >
            How It Works
          </a>

          <a
            href="/#Blogs"
            onClick={(e) => scrollToSection(e, "Blogs")}
            className="text-foreground/70 dark:text-foreground/80 hover:text-[#0F281E] dark:hover:text-white pb-1 transition-all cursor-pointer"
          >
            Stories
          </a>

          <NavLink
            data-testid="nav-contact"
            to="/contact"
            className={({ isActive }) =>
              isActive
                ? "text-[#0F281E] dark:text-[#F5C754] font-bold border-b-2 border-[#C8A977] pb-1 transition-all"
                : "text-foreground/70 dark:text-foreground/80 hover:text-[#0F281E] dark:hover:text-white pb-1 transition-all"
            }
          >
            Contact Us
          </NavLink>

        </nav>

        {/* DESKTOP & MOBILE RIGHT ACTION AREA */}
        <div className="flex items-center gap-3 sm:gap-4 text-sm font-medium">
          <ThemeToggle />

          {/* DESKTOP BUTTONS */}
          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <>
                <button
                  data-testid="nav-dashboard"
                  onClick={() => nav(dashPath)}
                  className="text-sm font-medium text-foreground/80 hover:text-[#0F281E] dark:hover:text-white transition-colors px-2 py-1"
                >
                  Dashboard
                </button>
                <button
                  data-testid="nav-[#logout]"
                  onClick={() => { logout(); nav("/"); }}
                  className="rounded-full bg-[#0F281E] hover:bg-[#162D20] text-white px-5 py-2 text-sm font-semibold shadow-xs transition-all hover:scale-[1.02]"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <button
                  data-testid="nav-register"
                  onClick={() => nav("/register")}
                  className="text-sm font-medium text-foreground/80 hover:text-[#0F281E] dark:hover:text-white transition-colors px-2 py-1"
                >
                  Register
                </button>

                <button
                  data-testid="nav-login"
                  onClick={() => nav("/login")}
                  className="rounded-full bg-[#0F281E] hover:bg-[#162D20] text-white px-5 py-2 text-sm font-semibold shadow-xs transition-all hover:scale-[1.02]"
                >
                  Sign In
                </button>
              </>
            )}
          </div>

          {/* MOBILE MENU TOGGLE BUTTON */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-xl text-foreground hover:bg-muted transition-colors"
            aria-label="Toggle Navigation Menu"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>

        </div>

      </div>

      {/* MOBILE MENU DRAWER OVERLAY */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-border/60 bg-[#FAF7F2]/98 dark:bg-[#121E16]/98 backdrop-blur-xl px-6 py-6 space-y-4 shadow-xl transition-all duration-300 animate-in fade-in slide-in-from-top-4">
          <nav className="flex flex-col space-y-3 font-medium text-base">
            <NavLink
              to="/trips"
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                isActive
                  ? "text-[#0F281E] dark:text-[#F5C754] font-bold py-1 border-l-2 border-[#C8A977] pl-3"
                  : "text-foreground/80 hover:text-[#0F281E] dark:hover:text-white py-1 pl-3 transition-colors"
              }
            >
              Trips
            </NavLink>

            <NavLink
              to="/parent-login"
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                isActive
                  ? "text-[#0F281E] dark:text-[#F5C754] font-bold py-1 border-l-2 border-[#C8A977] pl-3"
                  : "text-foreground/80 hover:text-[#0F281E] dark:hover:text-white py-1 pl-3 transition-colors"
              }
            >
              For Parents
            </NavLink>

            <a
              href="/#how"
              onClick={(e) => scrollToSection(e, "how")}
              className="text-foreground/80 hover:text-[#0F281E] dark:hover:text-white py-1 pl-3 transition-colors"
            >
              How It Works
            </a>

            <a
              href="/#Blogs"
              onClick={(e) => scrollToSection(e, "Blogs")}
              className="text-foreground/80 hover:text-[#0F281E] dark:hover:text-white py-1 pl-3 transition-colors"
            >
              Stories
            </a>

            <NavLink
              to="/contact"
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                isActive
                  ? "text-[#0F281E] dark:text-[#F5C754] font-bold py-1 border-l-2 border-[#C8A977] pl-3"
                  : "text-foreground/80 hover:text-[#0F281E] dark:hover:text-white py-1 pl-3 transition-colors"
              }
            >
              Contact Us
            </NavLink>
          </nav>

          <div className="pt-4 border-t border-border/40 flex flex-col gap-2.5">
            {user ? (
              <>
                <button
                  onClick={() => { setMobileMenuOpen(false); nav(dashPath); }}
                  className="w-full text-center py-2.5 rounded-xl border border-border text-foreground font-semibold text-sm hover:bg-muted transition-colors"
                >
                  Dashboard
                </button>
                <button
                  onClick={() => { setMobileMenuOpen(false); logout(); nav("/"); }}
                  className="w-full text-center py-2.5 rounded-full bg-[#0F281E] text-white font-semibold text-sm hover:bg-[#162D20] transition-colors"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => { setMobileMenuOpen(false); nav("/register"); }}
                  className="w-full text-center py-2.5 rounded-xl border border-border text-foreground font-semibold text-sm hover:bg-muted transition-colors"
                >
                  Register
                </button>
                <button
                  onClick={() => { setMobileMenuOpen(false); nav("/login"); }}
                  className="w-full text-center py-2.5 rounded-full bg-[#0F281E] text-white font-semibold text-sm hover:bg-[#162D20] transition-colors"
                >
                  Sign In
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
