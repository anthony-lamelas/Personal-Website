import { useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import * as Dialog from "@radix-ui/react-dialog";
import { aboutMe } from "@/data/about";
import { contactLinks } from "@/data/contact";
import { achievements, education, experience, type TimelineEntry } from "@/data/experience";
import { projects, type Project } from "@/data/projects";
import { imageFit, isPaper } from "@/lib/projectMedia";
import { EGGS, type Place } from "./layout";
import { STOPS, type StopId } from "./rail";
import { PixelPicture, Sign } from "./Sign";
import { CinemaSign, VisitorsSign, WallSign } from "./VisitorSigns";
import type { Mark } from "./marks";
import type { Visitors, Wall } from "@/lib/backend";
import "./city.css";

const fit = (p: Project) => ({ whole: imageFit(p).includes("contain"), paper: imageFit(p).includes("white") });

const Bullets = ({ list }: { list: string[] }) => <ul className="sign-list">{list.map((x) => <li key={x}>{x}</li>)}</ul>;

const Entries = ({ list }: { list: TimelineEntry[] }) => (
  <>
    {list.map((e) => (
      <section key={e.title} className="sign-entry">
        <h3>{e.title}</h3>
        <p className="sign-note">{e.subtitle}</p>
        {e.note && <p>{e.note}</p>}
        <Bullets list={e.bullets} />
      </section>
    ))}
  </>
);

const ProjectSign = ({ project: p, onBack }: { project: Project; onBack?: () => void }) => (
  <Sign key={p.id} title={p.title} about={p.shortDescription} onBack={onBack} actions={<>
    {p.demo && <a href={p.demo} target="_blank" rel="noopener noreferrer" className="sign-button main">{isPaper(p.demo) ? "Paper" : "Live site"}</a>}
    {p.github && <a href={p.github} target="_blank" rel="noopener noreferrer" className="sign-button teal">Code</a>}
    <Link to={`/projects/${p.id}`} target="_blank" rel="noopener noreferrer" className="sign-button">Full page</Link>
  </>}>
    <div className="-order-1"><PixelPicture src={p.image} w={184} h={52} fluid {...fit(p)} /></div>
    <p className="sign-note">{p.role}</p>
    <Bullets list={p.features} />
    <ul className="sign-tags" aria-label="Technologies">{p.technologies.map((t) => <li key={t}>{t}</li>)}</ul>
  </Sign>
);

const Board = () => {
  const [id, setId] = useState<string | null>(null);
  const [last, setLast] = useState<string | null>(null);
  const picked = projects.find((p) => p.id === id);
  if (picked) return <ProjectSign project={picked} onBack={() => { setLast(id); setId(null); }} />;
  return (
    <Sign key="all" title="All projects" about={`${projects.length} projects. Pick one to read about it.`}>
      <ul className="sign-rows">
        {projects.map((p) => (
          <li key={p.id}>
            <button type="button" onClick={() => setId(p.id)} autoFocus={p.id === last} className="sign-row">
              <PixelPicture src={p.image} w={32} h={20} {...fit(p)} />
              <span><b>{p.title}</b><small>{p.technologies.slice(0, 3).join(", ")}</small></span>
            </button>
          </li>
        ))}
      </ul>
    </Sign>
  );
};

const About = () => (
  <Sign title="About me" actions={<Link to="/about" target="_blank" rel="noopener noreferrer" className="sign-button">Full page</Link>}>
    <div className="flex items-center gap-5">
      <PixelPicture src="/images/anthony-pixel.png" alt="Pixel portrait of Anthony Lamelas" w={40} h={40} />
      <p className="sign-lead">I build what interests me and automate everything else.</p>
    </div>
    {aboutMe.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
    <h3>Achievements</h3>
    <Entries list={achievements} />
  </Sign>
);

const Contact = () => (
  <Sign title="Contact" about="Reach out about opportunities, questions, or just to say hello.">
    <ul className="sign-rows">
      {contactLinks.map(({ name, handle, href }) => (
        <li key={name}>
          <a href={href} {...(href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="sign-row">
            <span className="min-w-0"><b>{name}</b><small>{handle}</small></span>
          </a>
        </li>
      ))}
    </ul>
  </Sign>
);

const Train = ({ here, onTravel }: { here: string; onTravel: (id: StopId) => void }) => (
  <Sign title="Where to?" about={`You're at ${STOPS.find((s) => s.id === here)?.name}. Pick a stop and wait here for your train.`}>
    <ul className="sign-rows">
      {STOPS.filter((s) => s.id !== here).map((s) => (
        <li key={s.id}>
          <button type="button" onClick={() => onTravel(s.id)} className="sign-row"><span><b>{s.name}</b><small>{s.about}</small></span></button>
        </li>
      ))}
    </ul>
  </Sign>
);

/** What each easter egg says when you find it. */
const LINES: Record<string, { title: string; line: string }> = {
  box: { title: "A cardboard box", line: "What's in the box?" },
  yoda: { title: "Master Yoda", line: "Do or do not. There is no try." },
  packers: { title: "The frozen tundra", line: "Go Pack Go!" },
  heat: { title: "The Heat court", line: "Let's go Heat!" },
  merry: { title: "The Going Merry", line: "I'm gonna be King of the Pirates!" },
  dragon: { title: "The dragon", line: "Dracarys." },
};

/** What the backend has said so far, and what to do when the visitor paints. Null is for things that haven't arrived. */
export type Shared = { visitors: Visitors | null; wall: Wall | null; onDraft: (m: Mark | null) => void; onPainted: (wall: Wall) => void };

const Words = ({ place, onTravel, shared }: { place: Place; onTravel: (id: StopId) => void; shared: Shared }) => {
  switch (place.kind) {
    case "board": return <Board />;
    case "experience": return <Sign title="Experience"><Entries list={experience} /></Sign>;
    case "about": return <About />;
    case "education": return <Sign title="Education"><Entries list={education} /></Sign>;
    case "contact": return <Contact />;
    case "visitors": return <VisitorsSign visitors={shared.visitors} />;
    case "wall": return <WallSign wall={shared.wall} onDraft={shared.onDraft} onPainted={shared.onPainted} />;
    case "cinema": return <CinemaSign />;
    case "belen": return (
      <Sign title="Belen volleyball court" about="Navy and gold, for my high school. The ball is there to be kicked around.">
        <Entries list={education.filter((e) => e.title.startsWith("Belen"))} />
      </Sign>
    );
    case "box": case "egg": return <Sign title={LINES[place.id].title}><p className="sign-line">{LINES[place.id].line}</p></Sign>;
    case "train": return <Train here={place.id} onTravel={onTravel} />;
  }
};

/** Raises a signboard with the real content for whichever place the visitor opened. */
const PlacePanel = ({ place, found, shared, onClose, onTravel }: { place: Place | null; found: number; shared: Shared; onClose: () => void; onTravel: (id: StopId) => void }) => {
  // The words stay up while the sign sinks away.
  const [shown, setShown] = useState(place);
  if (place && place !== shown) setShown(place);
  return (
    <Dialog.Root open={!!place} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40" />
        <Dialog.Content className={`city-ui sign ${shown?.kind === "box" || shown?.kind === "egg" ? "sign-short" : ""} ${shown?.shot ? "sign-egg" : ""}`}
          style={shown?.shot?.above ? { "--above": `${shown.shot.above * 100}vh` } as CSSProperties : undefined}>
          <div className="sign-lamps" aria-hidden="true"><i /><i /></div>
          {shown?.egg && <p className="sign-found"><i aria-hidden="true" />Easter egg found: {found} of {EGGS.length}</p>}
          {shown && <Words key={shown.id} place={shown} onTravel={onTravel} shared={shared} />}
          <div className="sign-posts" aria-hidden="true"><i /><i /></div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

export default PlacePanel;
