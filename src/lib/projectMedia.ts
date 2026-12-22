import type { Project } from "@/types/project";

export const isPaper = (url: string) =>
  url.includes("arxiv.org") || url.includes("drive.google.com");

/** Diagrams and logos are shown whole; photos fill the frame. */
export const imageFit = (project: Project) => {
  if (
    project.id === "rl-hls" ||
    project.id === "scaling-semantic-categories-vision-transformers" ||
    project.image.includes("hls.png")
  ) {
    return "bg-white object-contain";
  }
  if (project.id === "svg-generation" || project.id === "science-qa") {
    return "object-contain";
  }
  return "object-cover";
};
