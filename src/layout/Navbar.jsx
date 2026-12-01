import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import { Link, NavLink } from "react-router-dom";
import { FaSun, FaMoon } from "react-icons/fa";
import { motion, AnimatePresence } from "framer-motion";
import { scrollToTop } from '../utils/scrollUtils';
import { useMediaQuery, useScrollDirection } from '../hooks/usePerformance';
import PropTypes from 'prop-types';

export const Navbar = ({ toggleDarkMode, darkMode }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [headerHeight, setHeaderHeight] = useState(0);
  const isTabletOrMobile = useMediaQuery('(max-width: 1024px)');
  const scrollDirection = useScrollDirection(10);
  const headerRef = useRef(null);
  
  // Only enable auto-hide on tablets and phones, always show on desktop
  const isNavbarVisible = isTabletOrMobile ? scrollDirection : true;

  const measureHeader = useCallback(() => {
    if (headerRef.current) {
      setHeaderHeight(headerRef.current.offsetHeight);
    }
  }, []);

  useEffect(() => {
    measureHeader();
    window.addEventListener("resize", measureHeader);
    return () => window.removeEventListener("resize", measureHeader);
  }, [measureHeader, darkMode]);

  // Re-measure after fonts/images settle
  useEffect(() => {
    const t = setTimeout(measureHeader, 100);
    return () => clearTimeout(t);
  }, [measureHeader]);

  const closeMenu = useCallback(() => {
    setIsOpen(false);
  }, []);

  const toggleMenu = useCallback(() => {
    setIsOpen((prev) => !prev);
  }, []);

  // Close menu after clicking a link (auto-collapse)
  const handleLinkClick = useCallback(() => {
    setIsOpen(false);
    scrollToTop();
  }, []);

  const handleNavLinkClick = () => {
    scrollToTop();
  };

  // Dim page interaction via backdrop; lock body scroll while open.
  // Also close if the page somehow scrolls (or user wheels/touches outside the drawer).
  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const isInDrawer = (target) => Boolean(target?.closest?.("[data-mobile-nav-drawer]"));

    const close = () => setIsOpen(false);

    const handleScrollClose = () => close();
    const handleWheel = (e) => {
      if (!isInDrawer(e.target)) close();
    };

    let touchStartY = null;
    const handleTouchStart = (e) => {
      touchStartY = e.touches[0]?.clientY ?? null;
    };
    const handleTouchMove = (e) => {
      if (touchStartY == null || isInDrawer(e.target)) return;
      const dy = Math.abs((e.touches[0]?.clientY ?? 0) - touchStartY);
      // Intentional scroll gesture on content/backdrop → close drawer
      if (dy > 24) close();
    };

    window.addEventListener("scroll", handleScrollClose, { passive: true, capture: true });
    window.addEventListener("wheel", handleWheel, { passive: true });
    window.addEventListener("touchstart", handleTouchStart, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: true });

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("scroll", handleScrollClose, { capture: true });
      window.removeEventListener("wheel", handleWheel);
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchmove", handleTouchMove);
    };
  }, [isOpen]);

  // Memoize navItems to prevent re-creation on every render
  const navItems = useMemo(
    () => [
      { name: "Home", path: "/" },
      { name: "About Us", path: "/about-us" },
      { name: "Activities", path: "/activities" },
      { name: "Events", path: "/events" },
      { name: "Resources", path: "/resources" },
      { name: "Join Us", path: "/volunteer" },
      { name: "Contact Us", path: "/contact-us" },
    ],
    []
  );

  return (
    <>
      <motion.div 
        ref={headerRef}
        className="sticky top-0 z-50 h-auto px-4 lg:px-5 flex justify-between items-center shadow-lg bg-white dark:bg-gray-800"
        initial={{ y: 0 }}
        animate={{ 
          y: isNavbarVisible ? 0 : "-100%"
        }}
        transition={{ 
          duration: 0.3,
          ease: "easeInOut"
        }}
      >
        {/* Logo Section */}
        <div className="flex items-center space-x-4">
          <div className="pt-1">
            <Link to="/" onClick={handleNavLinkClick} aria-label="Chinmaya Mission Vasai Home">
              <img
                src={darkMode ? "/images/lamp1.png" : "/images/lamp.png"}
                alt="Chinmaya Mission Vasai Logo"
                className="h-8 sm:h-12 md:h-16 lg:h-20 xl:h-24 w-auto"
                onLoad={measureHeader}
              />
            </Link>
          </div>
          <div>
            <Link to="/" onClick={handleNavLinkClick}>
              <h1 className="text-base sm:text-lg md:text-xl lg:text-2xl text-[#BC3612] dark:text-[#F47930] font-bold">
                CHINMAYA MISSION VASAI
              </h1>
            </Link>
            <Link to="/" onClick={handleNavLinkClick}>
              <p className="text-xs sm:text-sm md:text-base font-bold dark:text-white">
                Maximum Happiness To Maximum People
              </p>
              <p className="text-xs sm:text-sm md:text-base font-bold dark:text-white">
                For Maximum Time
              </p>
            </Link>
          </div>
        </div>

        {/* Hamburger Icon for Mobile / Tablet (theme toggle lives inside drawer) */}
        <div className="custom1250:hidden flex items-center">
          <button
            className="text-[#BC3612] dark:text-[#F47930] focus:outline-none p-1"
            onClick={toggleMenu}
            aria-label={isOpen ? "Close menu" : "Open menu"}
            aria-expanded={isOpen}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              className="w-8 h-8"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d={isOpen ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"}
              />
            </svg>
          </button>
        </div>

        {/* Navigation Section */}
        <nav className="hidden custom1250:flex flex-wrap items-center">
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {navItems.map((item, index) => (
              <li key={index}>
                <NavLink
                  to={item.path}
                  onClick={handleNavLinkClick}
                  className={({ isActive }) =>
                    `px-3 py-2 text-sm md:text-base lg:text-lg font-bold transition-colors ${
                      isActive
                        ? "text-[#BC3612] dark:text-[#F47930] underline underline-offset-4"
                        : "text-gray-800 dark:text-white hover:text-[#BC3612] dark:hover:text-[#F47930]"
                    }`
                  }
                >
                  {item.name}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        {/* Dark Mode Toggle Button for Larger Screens */}
        <div className="hidden custom1250:flex items-center space-x-4">
          <button
            onClick={toggleDarkMode}
            className="p-2 rounded-full bg-gray-100 dark:bg-gray-700 text-[#BC3612] dark:text-[#F47930] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#BC3612] dark:focus:ring-[#F47930]"
            aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
          >
            {darkMode ? <FaSun size={16} /> : <FaMoon size={16} />}
          </button>
        </div>
      </motion.div>

      {/* Mobile / tablet drawer + backdrop */}
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.button
              type="button"
              aria-label="Close menu"
              className="custom1250:hidden fixed inset-0 z-40 bg-black/40 backdrop-blur-[1px]"
              style={{ top: headerHeight || undefined }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={closeMenu}
            />
            <motion.nav
              data-mobile-nav-drawer
              className="custom1250:hidden px-4 pb-4 bg-white dark:bg-gray-900 shadow-md fixed z-40 w-full left-0 overflow-y-auto max-h-[calc(100dvh-var(--nav-h,80px))]"
              style={{
                top: headerHeight || 0,
                ["--nav-h"]: `${headerHeight || 80}px`,
              }}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25, ease: "easeInOut" }}
            >
              <ul className="space-y-1 pt-2">
                {navItems.map((item, index) => (
                  <li key={index}>
                    <NavLink
                      to={item.path}
                      onClick={handleLinkClick}
                      className={({ isActive }) =>
                        `block w-full text-left px-3 py-2.5 text-sm md:text-base font-bold transition-colors ${
                          isActive
                            ? "text-[#BC3612] dark:text-[#F47930] underline underline-offset-4"
                            : "text-gray-800 dark:text-white hover:text-[#BC3612] dark:hover:text-[#F47930]"
                        }`
                      }
                    >
                      {item.name}
                    </NavLink>
                  </li>
                ))}
              </ul>

              {/* Theme toggle inside hamburger drawer */}
              <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between px-3">
                <span className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                  {darkMode ? "Dark mode" : "Light mode"}
                </span>
                <button
                  onClick={toggleDarkMode}
                  className="p-2 rounded-full bg-gray-100 dark:bg-gray-700 text-[#BC3612] dark:text-[#F47930] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#BC3612] dark:focus:ring-[#F47930]"
                  aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
                >
                  {darkMode ? <FaSun size={16} /> : <FaMoon size={16} />}
                </button>
              </div>
            </motion.nav>
          </>
        )}
      </AnimatePresence>
    </>
  );
};

Navbar.propTypes = {
  toggleDarkMode: PropTypes.func.isRequired,
  darkMode: PropTypes.bool.isRequired,
};
