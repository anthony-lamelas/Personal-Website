export interface TimelineEntry {
  title: string;
  subtitle: string;
  note?: string;
  bullets: string[];
}

export const experience: TimelineEntry[] = [
  {
    title: "Forward Deployed Engineer Intern",
    subtitle: "Peri | September 2026 - December 2026",
    bullets: [
      "Built recruiting tools for Cognition in TypeScript and Python, including a map of every candidate interaction, a semantic layer for recruiting metrics, and alerts for stalled candidates and missing feedback",
      "Developed autonomous agents that source candidates, run outbound campaigns, handle replies, and triage applicants, letting Peri staff 30 roles with only two recruiters",
      "Created internal tools, including a Prime Agent-powered team chatbot, Slack automations, and parts of Peri's coding interface",
    ],
  },
  {
    title: "Software Engineering Intern",
    subtitle: "Google | May 2026 - August 2026",
    bullets: [
      "Engineered an AI agent in Python by developing custom skills and integrating into an existing MCP server to automate complex, context-aware experiment reporting",
      "Optimized a core SQL pipeline processing billions of telemetry data points by decoupling logic into an intermediate database layer, which improved data freshness by six times, lowered compute costs, and minimized engineering on-call burden",
    ],
  },
  {
    title: "Undergraduate AI Researcher",
    subtitle:
      "New York University (Ensure Research Group) | January 2026 - Present",
    bullets: [
      "Building an LLM-driven FPGA/ASIC design space exploration system in Python where models generate high-level synthesis (HLS) directives, evaluated using Vitis HLS",
      "Fine-tuning a Qwen-7B model using GRPO reinforcement learning to learn hardware optimization strategies",
    ],
  },
  {
    title: "Data Science and Applied AI Intern",
    subtitle: "Direct Supply | May 2025 - December 2025",
    bullets: [
      "Built SQL-powered tools from large datasets in Python, categorized them into specialized GPT-4o and GPT-4.1 agents using AutoGen, and used the agents to generate tailored sales talking points, reducing meeting prep time",
      "Delivered these agents through a RESTful API, integrated them into the frontend in React, and deployed to production on AWS ECS via GitLab CI/CD pipeline",
      "Achieved an 11% mean absolute percentage error on dispatch forecasting by training CatBoost and regression models using Scikit-learn in a Spark pipeline",
      "Increased service company readiness by writing a Python script leveraging AWS Lambda, SQS, and SES to send automated severe weather warnings",
    ],
  },
  {
    title: "Research Intern",
    subtitle: "Pomu (Fashion Manufacturer Recommendation) | April 2024 - May 2025",
    note: "Conducted research on improving vision transformer accuracy.",
    bullets: [
      "Utilized a CLIP-based image classification tool via UNIX command line to process over 500,000 images",
      "Scripted in Python to measure model accuracy and analyze semantic category scaling trends",
      "Authored research findings in LaTeX for academic publication",
    ],
  },
  {
    title: "Engineering Teaching Assistant",
    subtitle: "NYU Tandon EG-UY 1004 | August 2024 - Present",
    note: "Mentoring freshman students in their semester long design project for the Intro to Engineering class.",
    bullets: [
      "Head of payroll auditing work hours and visualizing financial data",
      "Assisting over 350 students in the design of prototypes, focusing on circuitry, programming, and CAD",
      "Promoting teamwork, leadership, and technical development",
    ],
  },
  {
    title: "Data & Analytics Intern",
    subtitle: "NZXT (PC Gaming Hardware) | June 2022 - July 2022",
    note: "Analyzing data leading to strategic recommendations.",
    bullets: [
      "Composed SQL queries in Mode (a web-based analytics platform) to pull data from the Snowflake data warehouse",
      "Analyzed over 75 fields of PC monitoring data by running tailored SQL queries and identifying key relationships among tables, leading to informed strategic recommendations utilizing Tableau",
    ],
  },
];

export const education: TimelineEntry[] = [
  {
    title: "New York University Tandon School of Engineering",
    subtitle: "Sep 2023 - December 2026 | New York, NY",
    note: "Major: Computer Science, Minor: Mathematics",
    bullets: ["Dean's List"],
  },
  {
    title: "Belen Jesuit Preparatory School",
    subtitle: "August 2019 - May 2023 | Miami, FL",
    note: "High School Diploma",
    bullets: ["Cum Laude"],
  },
];

export const achievements: TimelineEntry[] = [
  {
    title: "Walmart Sophomore Summit (Software Engineering Track)",
    subtitle: "Walmart Global Tech | April 2025",
    note: "Selected as one of 100 participants from 3,000+ applicants for the Walmart Sophomore Summit – SWE Track.",
    bullets: [
      "Engaged in hands-on workshops, networking, and technical sessions with Walmart Global Tech engineers",
    ],
  },
  {
    title: "Kohl's Emerging Talent Summit",
    subtitle: "Kohl's | April 2025",
    note: "Selected as one of 200 participants for the Kohl's Emerging Talent Summit.",
    bullets: [
      "Engaged in workshops, networking, and interviews with other students and members of the Kohl's team",
    ],
  },
];
