import { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useReducedMotion } from "framer-motion";
import Ledge from "@/components/pixel/Ledge";
import TypedRoles from "@/components/pixel/TypedRoles";
import { StartOpen } from "@/components/start/visit";

const ROLES = ["Software Engineer", "AI Engineer", "Data Scientist"];

/** The moving skyline is about 1 MB, so it waits until the page has loaded and can be seen. */
const useSkylineLoop = () => {
  const reduceMotion = useReducedMotion();
  const covered = useContext(StartOpen);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (covered || reduceMotion || connection?.saveData) {
      setReady(false);
      return;
    }
    const show = () => setReady(true);
    if (document.readyState === "complete") {
      show();
      return;
    }
    window.addEventListener("load", show);
    return () => window.removeEventListener("load", show);
  }, [covered, reduceMotion]);

  return ready;
};

const RooftopHero = () => {
  const loop = useSkylineLoop();

  return (
    <section className="rooftop-hero">
      <div className="rooftop-scene" aria-hidden="true">
        <img src="/images/city/skyline.webp" alt="" width={960} height={460} />
        {loop && <img src="/images/city/skyline-loop.webp" alt="" width={960} height={460} />}
      </div>
      <div className="rooftop-shade" />

      <div className="rooftop-copy relative z-10 mx-auto max-w-7xl px-4 pt-28 sm:px-6 lg:px-8 lg:pt-36">
        <h1 className="font-display text-5xl font-semibold leading-[1.05] text-cream sm:text-6xl lg:text-[5rem]">
          Hi, I'm{" "}
          <br />
          Anthony Lamelas
        </h1>
        <p className="mt-4 font-display text-2xl font-semibold text-peach-300 sm:text-3xl">
          <TypedRoles roles={ROLES} />
        </p>
        <p className="mt-3 max-w-[30rem] text-lg text-cream sm:text-xl">
          I build AI agents, machine learning systems, and{" "}
          <span className="whitespace-nowrap">full-stack</span> software. Computer
          Science at NYU Tandon.
        </p>
        <div className="mt-6 flex flex-wrap gap-3.5">
          <Link to="/projects" className="pixel-btn pixel-btn-go">
            View my work
          </Link>
          <a
            href="https://github.com/anthony-lamelas"
            target="_blank"
            rel="noopener noreferrer"
            className="pixel-btn pixel-btn-alt"
          >
            GitHub
          </a>
        </div>
      </div>

      <Ledge walks at={0.56} className="rooftop-ledge" />
    </section>
  );
};

export default RooftopHero;
