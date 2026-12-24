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
    <article className="pixel-card pixel-card-link group relative flex h-full flex-col">
      <div className="pixel-cover">
        <img src={project.image} alt="" loading="lazy" decoding="async" className={`h-full w-full ${imageFit(project)}`} />
      </div>
      <div className="flex flex-1 flex-col p-6">
        <h3 className="mb-2 text-2xl font-semibold leading-tight text-cream">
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
              className="pixel-tag"
            >
              {tech}
            </span>
          ))}
          {extraTags > 0 && (
            <span className="pixel-tag">
              +{extraTags}
            </span>
          )}
        </div>

        <div className="mt-5 flex items-center justify-between border-t-4 border-[#46303d] pt-4">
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
            className="inline-flex items-center gap-1 bg-[#46303d] px-3 py-1.5 text-sm font-semibold text-copper-300 group-hover:bg-[#ffb45c] group-hover:text-ink"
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
