import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X, Github, Linkedin } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const Navigation = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  const navItems = [
    { path: "/", label: "Home" },
    { path: "/about", label: "About" },
    { path: "/projects", label: "Projects" },
    { path: "/contact", label: "Contact" },
  ];

  // Blur + border the bar once the user scrolls past the hero fold
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <nav
      className={`fixed top-0 z-50 w-full ${
        scrolled
          ? "border-b-4 border-[#160d13] bg-[#33222d]"
          : "border-b-4 border-transparent"
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <Link
            to="/"
            className="font-display text-2xl font-semibold text-cream hover:text-[#ffc67f]"
          >
            Anthony Lamelas
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`relative px-3 py-2 font-semibold ${
                  isActive(item.path)
                    ? "text-cream"
                    : "text-cream hover:text-[#ffc67f]"
                }`}
              >
                {item.label}
                {isActive(item.path) && (
                  <motion.span
                    layoutId="nav-active"
                    className="absolute inset-x-3 bottom-0 h-1 bg-[#ffb45c]"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
              </Link>
            ))}

            <div className="ml-3 flex items-center gap-1 border-l-4 border-white/15 pl-3">
              <a
                href="https://github.com/anthony-lamelas"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub"
                className="p-2 text-cream hover:text-[#ffc67f]"
              >
                <Github size={18} />
              </a>
              <a
                href="https://www.linkedin.com/in/anthonylamelas/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn"
                className="p-2 text-cream hover:text-[#ffc67f]"
              >
                <Linkedin size={18} />
              </a>
            </div>
            <Link to="/city" className="pixel-btn pixel-btn-alt pixel-btn-sm ml-3">
              Enter the city
            </Link>
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden">
            <button
              onClick={() => setIsOpen(!isOpen)}
              aria-label="Toggle menu"
              aria-expanded={isOpen}
              className="-mr-2 p-2 text-cream hover:text-[#ffc67f]"
            >
              {isOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        <AnimatePresence>
          {isOpen && (
            <motion.div
              className="md:hidden"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25 }}
            >
              <div className="pixel-card mb-3 mt-2 space-y-1 p-2">
                {navItems.map((item) => (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setIsOpen(false)}
                    className={`block px-3 py-2.5 text-base font-semibold ${
                      isActive(item.path)
                        ? "bg-[#46303d] text-[#ffc67f]"
                        : "text-cream hover:bg-[#46303d]"
                    }`}
                  >
                    {item.label}
                  </Link>
                ))}
                <Link
                  to="/city"
                  className="pixel-btn pixel-btn-alt w-full"
                >
                  Enter the city
                </Link>
                <div className="flex items-center gap-1 px-1 pt-1">
                  <a
                    href="https://github.com/anthony-lamelas"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="GitHub"
                    className="p-2 text-cream hover:text-[#ffc67f]"
                  >
                    <Github size={20} />
                  </a>
                  <a
                    href="https://www.linkedin.com/in/anthonylamelas/"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="LinkedIn"
                    className="p-2 text-cream hover:text-[#ffc67f]"
                  >
                    <Linkedin size={20} />
                  </a>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </nav>
  );
};

export default Navigation;
