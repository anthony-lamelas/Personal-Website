import {
  Briefcase,
  Award,
  GraduationCap,
} from "lucide-react";
import { Link } from "react-router-dom";
import Reveal from "@/components/Reveal";
import { aboutMe } from "@/data/about";
import { achievements, education, experience, type TimelineEntry } from "@/data/experience";

/** Animated vertical timeline used for Experience / Education / Achievements. */
const Timeline = ({ entries }: { entries: TimelineEntry[] }) => (
  <div className="relative space-y-8 pl-8">
    {/* The vertical rail */}
    <div className="absolute bottom-2 left-[6px] top-2 w-1 bg-[#5c3d4c]" />
    {entries.map((entry, i) => (
      <Reveal key={entry.title} delay={i * 0.08}>
        <div className="relative">
          {/* Node */}
          <span className="pixel-window pixel-window-lit absolute -left-8 top-1" />
          <h3 className="text-2xl font-semibold leading-tight text-cream">{entry.title}</h3>
          <p className="mb-2 text-sm text-copper-300">{entry.subtitle}</p>
          {entry.note && <p className="mb-3 text-sand-300">{entry.note}</p>}
          {entry.bullets.length > 0 && (
            <ul className="space-y-1.5 text-sand-300">
              {entry.bullets.map((bullet, b) => (
                <li key={b} className="flex gap-2">
                  <span className="mt-2 h-2 w-2 flex-shrink-0 bg-[#ffb45c]" />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
          )}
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
    <section className="pixel-card">
      <div className="p-5 sm:p-8">
        <div className="mb-8 flex items-center">
          <Icon className="mr-3 text-copper-400" size={28} />
          <h2 className="font-display text-4xl font-semibold text-cream">{title}</h2>
        </div>
        {children}
      </div>
    </section>
  </Reveal>
);

const About = () => {
  return (
    <div className="pt-16">
      <div className="mx-auto max-w-4xl px-4 py-20">
        {/* Header with Profile Picture */}
        <Reveal className="mb-16 text-center">
          <p className="eyebrow mb-4">Get to know me</p>
          <h1 className="mb-8 font-display text-5xl font-semibold text-cream sm:text-6xl">
            About Me
          </h1>

          <div className="flex justify-center">
            <div className="pixel-circle bg-[#ffb45c] p-2">
              <div className="pixel-circle h-72 w-72">
                {/* 40 dots at 8px each, the size of the steps in the frame */}
                <img
                  src="/images/anthony-pixel-teal.png"
                  alt="Pixel portrait of Anthony Lamelas"
                  className="pixelated relative -left-4 -top-2 h-80 w-80 max-w-none"
                />
              </div>
            </div>
          </div>
        </Reveal>

        {/* Main Content */}
        <div className="space-y-12">
          <Reveal>
            <section aria-label="My story" className="pixel-card">
              <div className="space-y-5 p-5 text-lg text-sand-300 sm:p-8">
                {aboutMe.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
              </div>
            </section>
          </Reveal>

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
          <h3 className="mb-4 font-display text-3xl font-semibold text-cream">
            Want to know more?
          </h3>
          <p className="mb-6 text-sand-300">
            I'd love to connect and discuss opportunities, projects, or just chat
            about technology.
          </p>
          <Link
            to="/contact"
            className="pixel-btn pixel-btn-go"
          >
            Get In Touch
          </Link>
        </Reveal>
      </div>
    </div>
  );
};

export default About;
