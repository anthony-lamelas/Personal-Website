import { Link } from "react-router-dom";
import ProjectCard from "@/components/ProjectCard";
import Reveal from "@/components/Reveal";
import RooftopHero from "@/components/pixel/RooftopHero";
import SectionHeading from "@/components/pixel/SectionHeading";
import { projects } from "@/data/projects";

/** `lit` picks which of the eight windows on the card glow at rest. */
const experienceHighlights = [
  {
    role: "Forward Deployed Engineer Intern",
    company: "Peri",
    period: "Sep 2026 – Dec 2026",
    blurb:
      "Built recruiting tools and AI agents that helped two recruiters staff 30 roles.",
    lit: [1, 2, 6],
  },
  {
    role: "Software Engineering Intern",
    company: "Google",
    period: "May 2026 – Aug 2026",
    blurb:
      "Built an AI agent that writes experiment reports, and sped up a SQL pipeline that handles billions of data points.",
    lit: [0, 3, 4, 7],
  },
  {
    role: "Undergraduate AI Researcher",
    company: "NYU (Ensure Research Group)",
    period: "Jan 2026 – Present",
    blurb:
      "LLM-driven FPGA/ASIC design-space exploration; fine-tuning Qwen-7B with GRPO reinforcement learning.",
    lit: [2, 5, 6],
  },
];

const coursework = [
  { name: "Data Structures & Algorithms", code: "CS-UY 1134" },
  { name: "Object Oriented Programming", code: "CS-UY 2124" },
  { name: "Discrete Mathematics", code: "MA-UY 2314" },
  { name: "Design & Analysis of Algorithms", code: "CS-UY 2413" },
  { name: "Intro to Databases", code: "CS-UY 3083" },
  { name: "Linear Algebra", code: "MA-UY 1044" },
  { name: "Computer Architecture & Organization", code: "CS-UY 2214" },
  { name: "Calculus I-III", code: "MA-UY 1324, 1124, 2114" },
  { name: "Probability & Statistics", code: "MA-UY 2224" },
  { name: "Machine Learning", code: "CS-UY 4563" },
  { name: "Operating Systems", code: "CS-UY 3224" },
  { name: "Software Engineering", code: "CS-UY 4513" },
  { name: "Natural Language Processing", code: "CSCI-UA 469" },
  { name: "Computer Security", code: "CS-UY 3923" },
  { name: "Deep Learning", code: "CS-GY 6953" },
  { name: "Big Data", code: "CS-GY 6513" },
];

const featuredProjects = projects.slice(0, 3);
const wrap = "mx-auto max-w-7xl px-4 sm:px-6 lg:px-8";

const Index = () => (
  <>
    <RooftopHero />

    <section className="py-20">
      <div className={wrap}>
        <SectionHeading icon="experience">Experience</SectionHeading>
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          {experienceHighlights.map((exp, i) => (
            <Reveal key={exp.company} delay={i * 0.1}>
              <article className="pixel-card flex h-full flex-col p-6">
                <div className="mb-5 flex gap-2" aria-hidden="true">
                  {Array.from({ length: 8 }, (_, w) => (
                    <span
                      key={w}
                      className={`pixel-window ${exp.lit.includes(w) ? "pixel-window-lit" : ""}`}
                    />
                  ))}
                </div>
                <h3 className="text-2xl font-semibold leading-tight text-cream">
                  {exp.role}
                </h3>
                <p className="mt-1.5 font-semibold text-[#ffb45c]">{exp.company}</p>
                <p className="mt-1 text-sm text-sand-300">{exp.period}</p>
                <p className="mt-4 text-sand-200">{exp.blurb}</p>
              </article>
            </Reveal>
          ))}
        </div>
        <Link to="/about" className="pixel-btn pixel-btn-alt mt-10">
          See my full experience
        </Link>
      </div>
    </section>

    <section className="bg-[#1d131a] py-20">
      <div className={wrap}>
        <SectionHeading icon="projects">Featured Projects</SectionHeading>
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
          {featuredProjects.map((project, i) => (
            <Reveal key={project.id} delay={i * 0.1} className="h-full">
              <ProjectCard project={project} />
            </Reveal>
          ))}
        </div>
        <Link to="/projects" className="pixel-btn pixel-btn-go mt-10">
          Browse all {projects.length} projects
        </Link>
      </div>
    </section>

    <section className="py-20">
      <div className={wrap}>
        <SectionHeading icon="coursework">Relevant Coursework</SectionHeading>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {coursework.map((course) => (
            <li key={course.name} className="pixel-slot px-5 py-4 text-cream">
              <span className="block">{course.name}</span>
              <span className="block text-sm text-sand-300">{course.code}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>

    <section className="px-4 pb-10 pt-6 text-center">
      <h2 className="font-display text-4xl font-semibold text-cream sm:text-6xl">
        Ready to collaborate?
      </h2>
      <p className="mx-auto mb-7 mt-4 max-w-xl text-xl text-sand-200">
        I'm always open to discussing new opportunities and interesting projects.
      </p>
      <div className="flex flex-wrap justify-center gap-3.5">
        <Link to="/contact" className="pixel-btn pixel-btn-go">
          Get in touch
        </Link>
        <a
          href="https://www.linkedin.com/in/anthonylamelas/"
          target="_blank"
          rel="noopener noreferrer"
          className="pixel-btn pixel-btn-alt"
        >
          LinkedIn
        </a>
      </div>
    </section>
  </>
);

export default Index;
