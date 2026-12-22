import type { ReactNode } from "react";
import { useParams, Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpRight,
  ExternalLink,
  FileText,
  Github,
} from "lucide-react";
import { projects } from "@/data/projects";
import { imageFit, isPaper } from "@/lib/projectMedia";

const button =
  "inline-flex items-center justify-center gap-2 rounded-lg px-6 py-3 font-semibold transition-colors";
const primaryButton = `${button} bg-gradient-to-r from-copper-500 to-peach-400 text-ink hover:from-copper-400 hover:to-peach-300`;
const outlineButton = `${button} border border-copper-400/40 text-copper-300 hover:border-copper-400 hover:bg-copper-400/10`;

const Fact = ({ label, children }: { label: string; children: ReactNode }) => (
  <div>
    <h2 className="mb-2 text-sm font-semibold text-sand-400">{label}</h2>
    {children}
  </div>
);

const ProjectDetail = () => {
  const { id } = useParams();
  const project = projects.find((p) => p.id === id);

  if (!project) {
    return (
      <div className="flex min-h-screen items-center justify-center pt-16">
        <div className="text-center">
          <h1 className="mb-4 text-4xl font-bold text-cream">Project Not Found</h1>
          <p className="mb-6 text-sand-300">
            The project you're looking for doesn't exist.
          </p>
          <Link to="/projects" className={primaryButton}>
            <ArrowLeft size={20} aria-hidden="true" />
            Back to Projects
          </Link>
        </div>
      </div>
    );
  }

  const contributors = (project.contributors ?? []).map((c) =>
    typeof c === "string" ? { name: c, linkedin: undefined } : c
  );
  const external = { target: "_blank", rel: "noopener noreferrer" };

  return (
    <div className="min-h-screen pt-16">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <Link
          to="/projects"
          className="mb-8 inline-flex items-center gap-2 text-copper-400 transition-colors hover:text-copper-300"
        >
          <ArrowLeft size={18} aria-hidden="true" />
          All projects
        </Link>

        {/* On phones the panel sits between the intro and the features */}
        <div className="grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:grid-rows-[auto_1fr]">
          <header>
            <h1 className="mb-5 font-display text-4xl font-bold text-cream sm:text-5xl">
              {project.title}
            </h1>
            <p className="text-lg text-sand-300 sm:text-xl">{project.description}</p>
          </header>

          <aside className="glass-card self-start overflow-hidden lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <img
              src={project.image}
              alt=""
              className={`aspect-video w-full ${imageFit(project)}`}
            />
            <div className="space-y-6 p-6">
              {(project.demo || project.github) && (
                <div className="flex flex-col gap-3">
                  {project.demo && (
                    <a href={project.demo} {...external} className={primaryButton}>
                      {isPaper(project.demo) ? (
                        <FileText size={18} aria-hidden="true" />
                      ) : (
                        <ExternalLink size={18} aria-hidden="true" />
                      )}
                      {isPaper(project.demo) ? "Read the paper" : "Visit live site"}
                    </a>
                  )}
                  {project.github && (
                    <a href={project.github} {...external} className={outlineButton}>
                      <Github size={18} aria-hidden="true" />
                      View code
                    </a>
                  )}
                </div>
              )}

              <Fact label="My role">
                <p className="text-cream">{project.role}</p>
              </Fact>

              <Fact label="Built with">
                <ul className="flex flex-wrap gap-2">
                  {project.technologies.map((tech) => (
                    <li
                      key={tech}
                      className="rounded-full bg-copper-500/10 px-3 py-1 text-xs text-copper-300"
                    >
                      {tech}
                    </li>
                  ))}
                </ul>
              </Fact>

              {contributors.length > 0 && (
                <Fact label="Worked with">
                  <ul className="space-y-1.5">
                    {contributors.map(({ name, linkedin }) => (
                      <li key={name} className="text-sand-300">
                        {linkedin ? (
                          <a
                            href={linkedin}
                            {...external}
                            className="text-copper-300 hover:underline"
                          >
                            {name}
                            <ArrowUpRight
                              className="ml-1 inline"
                              size={15}
                              aria-hidden="true"
                            />
                          </a>
                        ) : (
                          name
                        )}
                      </li>
                    ))}
                  </ul>
                </Fact>
              )}
            </div>
          </aside>

          <section>
            <h2 className="mb-5 font-display text-2xl font-bold text-cream">
              Key features
            </h2>
            <ul className="space-y-4">
              {project.features.map((feature) => (
                <li key={feature} className="flex gap-3 text-lg text-sand-300">
                  <span
                    aria-hidden="true"
                    className="mt-2.5 h-2 w-2 flex-shrink-0 rounded-full bg-copper-400"
                  />
                  {feature}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
};

export default ProjectDetail;
