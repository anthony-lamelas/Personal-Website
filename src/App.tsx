import { Suspense, lazy, useEffect, useState } from "react";

import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Outlet, Routes, Route, useLocation } from "react-router-dom";
import Index from "./pages/Index";
import About from "./pages/About";
import Projects from "./pages/Projects";
import ProjectDetail from "./pages/ProjectDetail";
import NotFound from "./pages/NotFound";
import Navigation from "./components/Navigation";
import Contact from "./pages/Contact";
import Ledge from "./components/pixel/Ledge";
import Recover from "./components/Recover";
import StartScreen from "./components/start/StartScreen";
import { HAZE, StartOpen, loadCity, setVisit, skyNow, visit } from "./components/start/visit";

import { countVisitor } from "./lib/backend";

// Three.js is large, so it stays out of the regular site.
const City = lazy(loadCity);

/** The regular site. A visit that begins on the home page gets the start screen first; links to other pages go straight in. */
export const SiteLayout = () => {
  const { pathname, search } = useLocation();
  const chosen = pathname !== "/" || new URLSearchParams(search).has("site");
  const [start, setStart] = useState(() => !chosen && visit() !== "site");
  const open = start && !chosen;

  useEffect(() => { if (chosen) { setVisit("site"); setStart(false); } }, [chosen]);
  useEffect(() => {
    if (!open) return;
    document.documentElement.style.overflow = "hidden";
    return () => { document.documentElement.style.overflow = ""; };
  }, [open]);

  return (
    <StartOpen.Provider value={open}>
      <div className="pixel-site flex min-h-screen flex-col" {...(open ? { inert: "" } : {})}>
        <Navigation />
        <main className="flex-1">
          <Outlet />
        </main>
        <Ledge at={0.5} />
      </div>
      {open && <StartScreen onSite={() => setStart(false)} />}
    </StartOpen.Provider>
  );
};

/** A new page starts at its top, unless the link points part of the way down it. */
const TopOfPage = () => {
  const { pathname, hash } = useLocation();
  useEffect(() => { if (!hash) window.scrollTo(0, 0); }, [pathname, hash]);
  return null;
};

const queryClient = new QueryClient();

const App = () => {
  // Everyone counts, whichever part of the site they came for, once they do something there.
  useEffect(() => { countVisitor(); }, []);
  return (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <TopOfPage />
        <Recover>
        <Routes>
          <Route path="/city" element={<Suspense fallback={<div className="fixed inset-0" style={{ background: HAZE[skyNow()] }} />}><City /></Suspense>} />
          <Route element={<SiteLayout />}>
            <Route path="/" element={<Index />} />
            <Route path="/about" element={<About />} />
            <Route path="/projects" element={<Projects />} />
            <Route path="/projects/:id" element={<ProjectDetail />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
        </Recover>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
  );
};

export default App;
