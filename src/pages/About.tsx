import { Card, CardContent } from "@/components/ui/card";
import {
  Briefcase,
  Award,
  GraduationCap,
} from "lucide-react";
import { Link } from "react-router-dom";
import Reveal from "@/components/Reveal";
import { achievements, education, experience, type TimelineEntry } from "@/data/experience";

/** Animated vertical timeline used for Experience / Education / Achievements. */
const Timeline = ({ entries }: { entries: TimelineEntry[] }) => (
  <div className="relative space-y-8 pl-8">
    {/* The vertical rail */}
    <div className="absolute bottom-2 left-[6px] top-2 w-px bg-gradient-to-b from-copper-400/60 via-copper-400/20 to-transparent" />
    {entries.map((entry, i) => (
      <Reveal key={entry.title} delay={i * 0.08}>
        <div className="relative">
          {/* Node */}
          <span className="absolute -left-[30px] top-1.5 h-3.5 w-3.5 rounded-full border-2 border-copper-400 bg-background shadow-[0_0_12px_hsl(27_80%_57%/0.7)]" />
          <h3 className="text-xl font-semibold text-cream">{entry.title}</h3>
          <p className="mb-2 text-sm text-copper-300">{entry.subtitle}</p>
          {entry.note && <p className="mb-3 text-sand-300">{entry.note}</p>}
          <ul className="space-y-1.5 text-sand-300">
            {entry.bullets.map((bullet, b) => (
              <li key={b} className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-copper-400/70" />
                <span>{bullet}</span>
              </li>
            ))}
          </ul>
        </div>
      </Reveal>
    ))}
  </div>
);

const SectionCard = ({
  icon: Icon,
  title,
  children,
}: {
  icon: typeof Briefcase;
  title: string;
  children: React.ReactNode;
}) => (
  <Reveal>
    <Card className="glass-card border-white/10 bg-white/[0.04]">
      <CardContent className="p-8">
        <div className="mb-8 flex items-center">
          <Icon className="mr-3 text-copper-400" size={28} />
          <h2 className="font-display text-3xl font-bold text-cream">{title}</h2>
        </div>
        {children}
      </CardContent>
    </Card>
  </Reveal>
);

const About = () => {
  return (
    <div className="min-h-screen pt-16">
      <div className="mx-auto max-w-4xl px-4 py-20">
        {/* Header with Profile Picture */}
        <Reveal className="mb-16 text-center">
          <p className="eyebrow mb-4">Get to know me</p>
          <h1 className="mb-8 font-display text-5xl font-bold text-cream">
            About Me
          </h1>

          <div className="mb-8 flex justify-center">
            <div className="relative">
              <div className="absolute -inset-2 rounded-full bg-gradient-to-r from-copper-500/40 to-peach-400/40 blur-xl" />
              <div className="relative h-72 w-72 overflow-hidden rounded-full border-2 border-copper-400/40">
                <img
                  src="/images/anthony.png"
                  alt="Anthony Lamelas"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>

          <p className="mx-auto max-w-3xl text-xl text-sand-300">
            Learn more about my journey, passions, and what drives me in the
            world of computer science.
          </p>
        </Reveal>

        {/* Main Content */}
        <div className="space-y-12">
          {/* Experience */}
          <SectionCard icon={Briefcase} title="Experience">
            <Timeline entries={experience} />
          </SectionCard>

          {/* Education */}
          <SectionCard icon={GraduationCap} title="Education">
            <Timeline entries={education} />
          </SectionCard>

          {/* Achievements */}
          <SectionCard icon={Award} title="Achievements">
            <Timeline entries={achievements} />
          </SectionCard>
        </div>

        {/* Contact CTA */}
        <Reveal className="mt-16 text-center">
          <h3 className="mb-4 font-display text-2xl font-bold text-cream">
            Want to know more?
          </h3>
          <p className="mb-6 text-sand-300">
            I'd love to connect and discuss opportunities, projects, or just chat
            about technology.
          </p>
          <Link
            to="/contact"
            className="inline-block rounded-lg bg-gradient-to-r from-copper-500 to-peach-400 px-6 py-3 font-semibold text-ink shadow-lg shadow-copper-500/25 transition-all duration-300 hover:scale-105 hover:shadow-copper-400/40"
          >
            Get In Touch
          </Link>
        </Reveal>
      </div>
    </div>
  );
};

export default About;
