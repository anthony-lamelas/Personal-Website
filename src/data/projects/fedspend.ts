import { Project } from "../../types/project";

export const fedspend: Project = {
  id: "fedspend",
  title: "FedSpend",
  shortDescription: "Tracks 20 years of U.S. government contracts and flags the ones most likely to be cut.",
  description: "The U.S. government publishes every contract it signs, but there's far too much data to open on a laptop. We built a pipeline on AWS that cleans it, makes it searchable with SQL, and updates every night. It also predicts which new contracts are at risk of being terminated.",
  technologies: ["Apache Spark", "AWS Glue", "Amazon S3", "Athena", "Apache Iceberg", "Spark MLlib", "Python", "SQL", "GitHub Actions"],
  // Photo: Andy Feliciotti, Unsplash License, https://unsplash.com/photos/6kA9FjqUxhM
  image: "/images/fedspend_cover.jpg",
  github: "https://github.com/anthony-lamelas/fedspend",
  role: "Data Engineer",
  features: [
    "Processed 203 GB of contract data with Spark on AWS Glue",
    "Updates nightly with new and changed contracts",
    "Scores each new contract's risk using only what's known the day it's signed"
  ],
  contributors: [
    { name: "Zicheng Teng" },
    { name: "Wes Zhuang" }
  ],
  screenshots: []
};
