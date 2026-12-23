import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, ExternalLink, FileText, Github } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { experience } from "@/data/experience";
import { projects, type Project } from "@/data/projects";
import { imageFit, isPaper } from "@/lib/projectMedia";
import type { Place } from "./layout";

const action = "inline-flex items-center gap-2 rounded-lg border border-copper-400/40 px-4 py-2 text-sm font-semibold text-copper-300 transition-colors hover:border-copper-500 hover:bg-copper-500 hover:text-ink";

const ProjectView = ({ project: p }: { project: Project }) => (
  <>
    <img src={p.image} alt="" className={`aspect-video w-full rounded-lg ${imageFit(p)}`} />
    <div>
      <SheetTitle className="font-display text-3xl font-bold text-cream">{p.title}</SheetTitle>
      <p className="mt-1 text-sm text-copper-300">{p.role}</p>
    </div>
    <SheetDescription className="text-base text-sand-300">{p.description}</SheetDescription>
    <ul className="list-disc space-y-1.5 pl-5 text-sand-300 marker:text-copper-400">
      {p.features.map((f) => <li key={f}>{f}</li>)}
    </ul>
    <ul className="flex flex-wrap gap-2" aria-label="Technologies">
      {p.technologies.map((t) => <li key={t} className="rounded-full bg-copper-500/10 px-3 py-1 text-xs text-copper-300">{t}</li>)}
    </ul>
    <div className="flex flex-wrap gap-3">
      {p.demo && (
        <a href={p.demo} target="_blank" rel="noopener noreferrer" className={action}>
          {isPaper(p.demo) ? <><FileText size={16} aria-hidden="true" />Paper</> : <><ExternalLink size={16} aria-hidden="true" />Live site</>}
        </a>
      )}
      {p.github && <a href={p.github} target="_blank" rel="noopener noreferrer" className={action}><Github size={16} aria-hidden="true" />Code</a>}
      <Link to={`/projects/${p.id}`} className={action}>Full page<ArrowUpRight size={16} aria-hidden="true" /></Link>
    </div>
  </>
);

const Board = () => {
  const [id, setId] = useState<string | null>(null);
  const picked = projects.find((p) => p.id === id);
  if (picked) {
    return (
      <>
        <button type="button" autoFocus onClick={() => setId(null)} className="inline-flex items-center gap-2 self-start text-sm text-copper-300 hover:text-copper-400">
          <ArrowLeft size={16} aria-hidden="true" />All projects
        </button>
        <ProjectView project={picked} />
      </>
    );
  }
  return (
    <>
      <SheetTitle className="font-display text-3xl font-bold text-cream">All projects</SheetTitle>
      <SheetDescription className="text-sand-300">{projects.length} projects. Pick one to read about it.</SheetDescription>
      <ul className="divide-y divide-white/10">
        {projects.map((p) => (
          <li key={p.id}>
            <button type="button" onClick={() => setId(p.id)} className="group flex w-full items-center gap-4 py-3 text-left">
              <img src={p.image} alt="" loading="lazy" className={`h-14 w-24 shrink-0 rounded ${imageFit(p)}`} />
              <span>
                <span className="block font-semibold text-cream group-hover:text-copper-300">{p.title}</span>
                <span className="block text-sm text-sand-400">{p.technologies.slice(0, 3).join(", ")}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
};

const Experience = () => (
  <>
    <SheetTitle className="font-display text-3xl font-bold text-cream">Experience</SheetTitle>
    <SheetDescription className="sr-only">Anthony's work and research history</SheetDescription>
    {experience.map((e) => (
      <section key={e.title} className="border-t border-white/10 pt-5">
        <h3 className="text-xl font-semibold text-cream">{e.title}</h3>
        <p className="mb-2 text-sm text-copper-300">{e.subtitle}</p>
        {e.note && <p className="mb-2 text-sand-300">{e.note}</p>}
        <ul className="list-disc space-y-1.5 pl-5 text-sand-300 marker:text-copper-400">
          {e.bullets.map((b) => <li key={b}>{b}</li>)}
        </ul>
      </section>
    ))}
  </>
);

/** Slides in with the real content for whichever place the visitor opened. */
const PlacePanel = ({ place, onClose }: { place: Place | null; onClose: () => void }) => {
  const project = place?.kind === "project" ? projects.find((p) => p.id === place.id) : undefined;
  return (
    <Sheet open={!!place} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="flex w-full flex-col gap-5 overflow-y-auto border-white/10 bg-[#241820] p-6 pt-12 sm:max-w-lg">
        {project && <ProjectView project={project} />}
        {place?.kind === "board" && <Board />}
        {place?.kind === "experience" && <Experience />}
      </SheetContent>
    </Sheet>
  );
};

export default PlacePanel;
