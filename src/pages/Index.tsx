import { useEffect, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  Briefcase,
  Github,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import ProjectCard from "@/components/ProjectCard";
import Reveal from "@/components/Reveal";
import { projects } from "@/data/projects";

const ROLES = [
  "Software Engineer",
  "AI Engineer",
  "Data Scientist",
];

const RoleRotator = () => {
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (reduceMotion) return;
    const timer = setInterval(
      () => setIndex((prev) => (prev + 1) % ROLES.length),
      2600
    );
    return () => clearInterval(timer);
  }, [reduceMotion]);

  const article = /^[aeiou]/i.test(ROLES[index]) ? "an" : "a";

  return (
    <>
      <span className="text-sand-400">{article}</span>
      <span className="relative inline-flex h-[1.2em] items-center overflow-hidden align-bottom">
        <AnimatePresence mode="wait">
          <motion.span
            key={index}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -14 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="text-gradient font-display font-semibold"
          >
            {ROLES[index]}
          </motion.span>
        </AnimatePresence>
      </span>
    </>
  );
};

const Index = () => {
  const reduceMotion = useReducedMotion();

  const experienceHighlights = [
    {
      role: "Forward Deployed Engineer Intern",
      company: "Peri",
      period: "Sep 2026 – Dec 2026",
      blurb:
        "Built recruiting tools and AI agents that helped two recruiters staff 30 roles.",
    },
    {
      role: "Software Engineering Intern",
      company: "Google",
      period: "May 2026 – Aug 2026",
      blurb:
        "Built an AI agent that writes experiment reports, and sped up a SQL pipeline that handles billions of data points.",
    },
    {
      role: "Undergraduate AI Researcher",
      company: "NYU (Ensure Research Group)",
      period: "Jan 2026 – Present",
      blurb:
        "LLM-driven FPGA/ASIC design-space exploration; fine-tuning Qwen-7B with GRPO reinforcement learning.",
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

  const container = {
    hidden: {},
    show: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } },
  };
  const item = {
    hidden: { opacity: 0, y: 24 },
    show: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const },
    },
  };

  return (
    <div className="pt-16">
      {/* Hero Section */}
      <section className="relative flex min-h-screen items-center justify-center px-4">
        <motion.div
          className="mx-auto max-w-4xl text-center"
          variants={container}
          initial={reduceMotion ? false : "hidden"}
          animate={reduceMotion ? false : "show"}
        >
          <motion.p variants={item} className="eyebrow mb-6">
            Computer Science · NYU Tandon · Google
          </motion.p>

          <motion.h1
            variants={item}
            className="mb-6 font-display text-5xl font-bold leading-tight text-cream md:text-7xl"
          >
            Hi, I'm <span className="text-gradient">Anthony Lamelas</span>
          </motion.h1>

          <motion.div
            variants={item}
            className="mb-8 flex items-center justify-center gap-2 text-2xl md:text-3xl"
          >
            <span className="text-sand-400">I'm</span>
            <RoleRotator />
          </motion.div>

          <motion.p
            variants={item}
            className="mx-auto mb-10 max-w-2xl text-lg text-sand-300 md:text-xl"
          >
            I build AI agents, machine learning systems, and full-stack software.
          </motion.p>

          <motion.div
            variants={item}
            className="flex flex-col justify-center gap-4 sm:flex-row"
          >
            <Link
              to="/projects"
              className="group inline-flex items-center justify-center rounded-lg bg-gradient-to-r from-copper-500 to-peach-400 px-8 py-3 font-semibold text-ink shadow-lg shadow-copper-500/25 transition-all duration-300 hover:scale-105 hover:shadow-copper-400/40"
            >
              View My Work
              <ArrowRight
                className="ml-2 transition-transform group-hover:translate-x-1"
                size={20}
              />
            </Link>
            <Link
              to="/about"
              className="inline-flex items-center justify-center rounded-lg border border-copper-400/40 px-8 py-3 font-semibold text-copper-300 transition-all duration-300 hover:border-copper-400 hover:bg-copper-400/10"
            >
              Learn More About Me
            </Link>
            <a
              href="https://github.com/anthony-lamelas"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center rounded-lg border border-white/10 px-8 py-3 font-semibold text-sand-200 transition-all duration-300 hover:border-white/30 hover:bg-white/5"
            >
              <Github className="mr-2" size={20} />
              GitHub
            </a>
          </motion.div>
        </motion.div>

        {/* Scroll Indicator */}
        <div className="absolute bottom-8 flex w-full justify-center">
          <div className="flex animate-bounce flex-col items-center">
            <span className="mb-2 text-sm text-sand-400">Scroll for More</span>
            <ChevronDown className="text-copper-400" size={24} />
          </div>
        </div>
      </section>

      {/* Experience Highlight Section */}
      <section className="px-4 py-20">
        <div className="mx-auto max-w-6xl">
          <Reveal className="mb-12 text-center">
            <p className="eyebrow mb-3">Where I've worked</p>
            <h2 className="font-display text-4xl font-bold text-cream">
              Experience Highlights
            </h2>
          </Reveal>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {experienceHighlights.map((exp, i) => (
              <Reveal key={exp.company} delay={i * 0.1}>
                <Card className="glass-card card-hover h-full border-white/10 bg-white/[0.04]">
                  <CardContent className="flex h-full flex-col p-6">
                    <Briefcase className="mb-4 text-copper-400" size={26} />
                    <h3 className="text-lg font-semibold text-cream">
                      {exp.role}
                    </h3>
                    <p className="mb-1 text-copper-300">{exp.company}</p>
                    <p className="mb-4 text-xs text-sand-400">
                      {exp.period}
                    </p>
                    <p className="text-sm leading-relaxed text-sand-300">
                      {exp.blurb}
                    </p>
                  </CardContent>
                </Card>
              </Reveal>
            ))}
          </div>
          <Reveal className="mt-10 text-center">
            <Link
              to="/about"
              className="group inline-flex items-center font-medium text-copper-400 transition-colors hover:text-copper-300"
            >
              See my full experience
              <ArrowRight
                className="ml-1.5 transition-transform group-hover:translate-x-1"
                size={18}
              />
            </Link>
          </Reveal>
        </div>
      </section>

      {/* Featured Projects Section */}
      <section className="bg-black/20 px-4 py-20">
        <div className="mx-auto max-w-6xl">
          <Reveal className="mb-12 text-center">
            <p className="eyebrow mb-3">Selected work</p>
            <h2 className="font-display text-4xl font-bold text-cream">
              Featured Projects
            </h2>
          </Reveal>
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            {featuredProjects.map((project, i) => (
              <Reveal key={project.id} delay={i * 0.1} className="h-full">
                <ProjectCard project={project} />
              </Reveal>
            ))}
          </div>
          <Reveal className="mt-10 text-center">
            <Link
              to="/projects"
              className="group inline-flex items-center font-medium text-copper-400 transition-colors hover:text-copper-300"
            >
              Browse all projects
              <ArrowRight
                className="ml-1.5 transition-transform group-hover:translate-x-1"
                size={18}
              />
            </Link>
          </Reveal>
        </div>
      </section>

      {/* Coursework Section */}
      <section className="px-4 py-20">
        <div className="mx-auto max-w-6xl">
          <Reveal className="mb-12 text-center">
            <p className="eyebrow mb-3">Academic foundation</p>
            <h2 className="font-display text-4xl font-bold text-cream">
              Relevant Coursework
            </h2>
          </Reveal>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {coursework.map((course, i) => (
              <Reveal key={course.name} delay={(i % 3) * 0.06}>
                <Collapsible>
                  <Card className="glass-card border-white/10 bg-white/[0.04] transition-colors hover:border-copper-400/30">
                    <CollapsibleTrigger className="w-full text-left">
                      <CardContent className="p-6">
                        <div className="flex items-center">
                          <BookOpen className="mr-3 text-copper-400" size={20} />
                          <h3 className="text-lg font-medium text-cream">
                            {course.name}
                          </h3>
                        </div>
                      </CardContent>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <div className="px-6 pb-4 text-sand-300">
                        Course Code:{" "}
                        <span className="text-copper-300">
                          {course.code}
                        </span>
                      </div>
                    </CollapsibleContent>
                  </Card>
                </Collapsible>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="px-4 py-20">
        <Reveal className="mx-auto max-w-4xl text-center">
          <h2 className="mb-6 font-display text-4xl font-bold text-cream">
            Ready to collaborate?
          </h2>
          <p className="mb-8 text-xl text-sand-300">
            I'm always open to discussing new opportunities and interesting
            projects.
          </p>
          <Link
            to="/contact"
            className="group inline-flex items-center rounded-lg bg-gradient-to-r from-copper-500 to-peach-400 px-8 py-3 font-semibold text-ink shadow-lg shadow-copper-500/25 transition-all duration-300 hover:scale-105 hover:shadow-copper-400/40"
          >
            Get In Touch
            <ArrowRight
              className="ml-2 transition-transform group-hover:translate-x-1"
              size={20}
            />
          </Link>
        </Reveal>
      </section>
    </div>
  );
};

export default Index;
