import { Link } from "react-router-dom";
import { ArrowUpRight, ExternalLink, FileText, Github } from "lucide-react";
import { imageFit, isPaper } from "@/lib/projectMedia";
import type { Project } from "@/types/project";

const outLink =
  "inline-flex items-center gap-1.5 py-1.5 text-sm text-sand-300 transition-colors hover:text-copper-300";

/**
 * The title link stretches over the whole card. The outside links sit above it,
 * and the tags and bottom bar are pinned so they line up across a row.
 */
const ProjectCard = ({ project }: { project: Project }) => {
  const extraTags = project.technologies.length - 2;

  return (
    <article className="glass-card card-hover group relative flex h-full flex-col overflow-hidden focus-within:border-copper-400/60">
      <div className="aspect-video overflow-hidden">
        <img
          src={project.image}
          alt=""
          loading="lazy"
          className={`h-full w-full transition-transform duration-500 group-hover:scale-105 ${imageFit(project)}`}
        />
      </div>
      <div className="flex flex-1 flex-col p-6">
        <h3 className="mb-2 text-xl font-bold text-cream">
          <Link
            to={`/projects/${project.id}`}
            className="outline-none after:absolute after:inset-0 after:z-10 after:content-['']"
          >
            {project.title}
          </Link>
        </h3>
        <p className="mb-5 line-clamp-3 text-sand-300">
          {project.shortDescription}
        </p>

        <div className="mt-auto flex gap-2 overflow-hidden whitespace-nowrap">
          {project.technologies.slice(0, 2).map((tech) => (
            <span
              key={tech}
              className="rounded-full bg-copper-500/10 px-3 py-1 text-xs text-copper-300"
            >
              {tech}
            </span>
          ))}
          {extraTags > 0 && (
            <span className="rounded-full bg-white/5 px-3 py-1 text-xs text-sand-300">
              +{extraTags}
            </span>
          )}
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-5">
          <div className="relative z-20 flex gap-4">
            {project.github && (
              <a href={project.github} target="_blank" rel="noopener noreferrer" className={outLink}>
                <Github size={18} aria-hidden="true" />
                Code
              </a>
            )}
            {project.demo && (
              <a href={project.demo} target="_blank" rel="noopener noreferrer" className={outLink}>
                {isPaper(project.demo) ? (
                  <FileText size={18} aria-hidden="true" />
                ) : (
                  <ExternalLink size={18} aria-hidden="true" />
                )}
                {isPaper(project.demo) ? "Paper" : "Live site"}
              </a>
            )}
          </div>
          <span
            aria-hidden="true"
            className="inline-flex items-center gap-1 rounded-lg border border-copper-400/40 px-3 py-1.5 text-sm font-semibold text-copper-300 transition-colors group-hover:border-copper-500 group-hover:bg-copper-500 group-hover:text-ink"
          >
            Open
            <ArrowUpRight size={16} />
          </span>
        </div>
      </div>
    </article>
  );
};

export default ProjectCard;
