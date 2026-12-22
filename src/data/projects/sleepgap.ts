import { Project } from "../../types/project";

export const sleepgap: Project = {
  id: "sleepgap",
  title: "SleepGap",
  shortDescription: "Do state laws affect how much we sleep? I used 2.64 million CDC survey responses to find out.",
  description: "I compared a decade of CDC sleep surveys with each state's labor laws. The share of workers sleeping under 7 hours rose 3.2 points in states with no labor protections and 1.5 points in states with the most. That doesn't prove the laws are the reason, but the gap is interesting. You can explore the results on the site or ask its chatbot about them.",
  technologies: ["Python", "React", "Vite", "Claude API", "Scikit-learn", "Vercel", "Upstash Redis", "GitHub Actions"],
  // Photo: Jp Valery, Unsplash License, https://unsplash.com/photos/DE9MM2voqKc
  image: "/images/sleepgap_cover.jpg",
  github: "https://github.com/anthony-lamelas/sleepgap",
  demo: "https://sleepgap.vercel.app",
  role: "Solo Developer",
  features: [
    "Combined CDC surveys, state labor laws, and 1.27 million state bills",
    "Tested the results against retirees, who shouldn't be affected by work laws",
    "Built an interactive site with charts and a Claude-powered chatbot"
  ],
  screenshots: ["/images/sleepgap_home.jpg", "/images/sleepgap_findings.jpg", "/images/sleepgap_chat.jpg"]
};
