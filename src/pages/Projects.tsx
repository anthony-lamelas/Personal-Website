import { useState, useMemo } from "react";
import { Search, X } from "lucide-react";
import { projects } from "@/data/projects";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import ProjectCard from "@/components/ProjectCard";
import Reveal from "@/components/Reveal";

const PROGRAMMING_LANGUAGES = [
  "Python",
  "JavaScript",
  "TypeScript",
  "Java",
  "C++",
  "C",
  "Ruby",
  "HTML/CSS",
  "SQL",
];

const Projects = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>([]);

  // Get available languages that exist in projects
  const availableLanguages = useMemo(() => {
    const langSet = new Set<string>();
    projects.forEach((project) => {
      project.technologies.forEach((tech) => {
        if (PROGRAMMING_LANGUAGES.includes(tech)) {
          langSet.add(tech);
        }
      });
    });
    return PROGRAMMING_LANGUAGES.filter((lang) => langSet.has(lang));
  }, []);

  // Filter projects based on search and selected languages
  const filteredProjects = useMemo(() => {
    return projects.filter((project) => {
      const searchLower = searchQuery.toLowerCase();
      const matchesSearch =
        searchQuery === "" ||
        project.title.toLowerCase().includes(searchLower) ||
        project.shortDescription.toLowerCase().includes(searchLower) ||
        project.technologies.some((tech) => tech.toLowerCase().includes(searchLower));

      const matchesLanguage =
        selectedLanguages.length === 0 ||
        selectedLanguages.some((lang) => project.technologies.includes(lang));

      return matchesSearch && matchesLanguage;
    });
  }, [searchQuery, selectedLanguages]);

  const toggleLanguage = (lang: string) => {
    setSelectedLanguages((prev) =>
      prev.includes(lang)
        ? prev.filter((l) => l !== lang)
        : [...prev, lang]
    );
  };

  const clearFilters = () => {
    setSearchQuery("");
    setSelectedLanguages([]);
  };

  const hasActiveFilters = searchQuery !== "" || selectedLanguages.length > 0;

  return (
    <div className="min-h-screen pt-16">
      <div className="mx-auto max-w-7xl px-4 py-20">
        {/* Header */}
        <Reveal className="mb-12 text-center">
          <p className="eyebrow mb-3">Selected work</p>
          <h1 className="mb-6 font-display text-5xl font-bold text-cream">
            My Projects
          </h1>
          <p className="mx-auto max-w-3xl text-xl text-sand-300">
            A collection of projects that showcase my skills in web development,
            AI/ML, and more. Each project represents a unique challenge and
            learning opportunity.
          </p>
        </Reveal>

        {/* Filter Bar */}
        <Reveal className="mb-10 space-y-4">
          {/* Search and Clear */}
          <div className="flex flex-col gap-4 sm:flex-row">
            <div className="relative flex-1">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 text-sand-400"
                size={20}
              />
              <Input
                type="text"
                placeholder="Search projects..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="border-white/10 bg-white/[0.04] pl-10 text-cream placeholder:text-sand-400 focus:border-copper-500 focus:ring-copper-500/20"
              />
            </div>
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="flex items-center gap-2 rounded-lg bg-white/[0.06] px-4 py-2 text-sand-300 transition-all duration-200 hover:bg-white/10 hover:text-cream"
              >
                <X size={16} />
                Clear filters
              </button>
            )}
          </div>

          {/* Language Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-2 text-xs uppercase tracking-wider text-sand-400">
              Language:
            </span>
            {availableLanguages.map((lang) => (
              <Badge
                key={lang}
                variant={selectedLanguages.includes(lang) ? "default" : "outline"}
                className={`cursor-pointer transition-all duration-200 ${
                  selectedLanguages.includes(lang)
                    ? "border-copper-500 bg-copper-500 text-ink hover:bg-copper-400"
                    : "border-white/15 bg-white/[0.04] text-sand-300 hover:border-copper-400/40 hover:bg-white/10"
                }`}
                onClick={() => toggleLanguage(lang)}
              >
                {lang}
              </Badge>
            ))}
          </div>
        </Reveal>

        {/* Projects Grid */}
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
          {filteredProjects.length > 0 ? (
            filteredProjects.map((project, i) => (
              <Reveal key={project.id} delay={(i % 3) * 0.08} className="h-full">
                <ProjectCard project={project} />
              </Reveal>
            ))
          ) : (
            <div className="col-span-full py-16 text-center">
              <p className="text-lg text-sand-400">
                No projects match your filters.
              </p>
              <button
                onClick={clearFilters}
                className="mt-4 text-copper-400 underline hover:text-copper-300"
              >
                Clear all filters
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Projects;
