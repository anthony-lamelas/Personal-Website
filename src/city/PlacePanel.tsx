import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import * as Dialog from "@radix-ui/react-dialog";
import { aboutMe } from "@/data/about";
import { contactLinks } from "@/data/contact";
import { achievements, education, experience, type TimelineEntry } from "@/data/experience";
import { projects, type Project } from "@/data/projects";
import { imageFit, isPaper } from "@/lib/projectMedia";
import { EGGS, type Place } from "./layout";
import { STOPS, type StopId } from "./rail";
import "./city.css";

/** A picture redrawn at the city's pixel size. `w` and `h` count big pixels; `dot` is how large each one is. */
const PixelPicture = ({ src, w, h, dot = 3, whole = false, paper = false, alt = "", fluid = false }: { src: string; w: number; h: number; dot?: number; whole?: boolean; paper?: boolean; alt?: string; fluid?: boolean }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const image = new Image();
    let live = true;
    image.onload = () => {
      const c = ref.current?.getContext("2d");
      if (!live || !c) return;
      c.fillStyle = paper ? "#fff" : "#241820";
      c.fillRect(0, 0, w, h);
      c.imageSmoothingQuality = "high";
      const k = (whole ? Math.min : Math.max)(w / image.naturalWidth, h / image.naturalHeight);
      const iw = image.naturalWidth * k, ih = image.naturalHeight * k;
      c.drawImage(image, (w - iw) / 2, (h - ih) / 2, iw, ih);
    };
    image.src = src;
    return () => { live = false; };
  }, [src, w, h, whole, paper]);
  return (
    <canvas ref={ref} width={w} height={h} className="sign-picture shrink-0" style={fluid ? { width: "calc(100% - 8px)" } : { width: w * dot, height: h * dot }}
      {...(alt ? { role: "img", "aria-label": alt } : { "aria-hidden": true })} />
  );
};
const fit = (p: Project) => ({ whole: imageFit(p).includes("contain"), paper: imageFit(p).includes("white") });

/** The lamp-lit signboard every place opens onto. */
const Sign = ({ title, about, onBack, actions, children }: { title: string; about?: string; onBack?: () => void; actions?: ReactNode; children?: ReactNode }) => {
  // The words take the keyboard, so the arrow keys scroll them straight away.
  const words = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!words.current?.contains(document.activeElement)) words.current?.focus({ preventScroll: true });
  }, []);
  return (
  <div className="sign-board">
    <div className="sign-stone">
      <div className="sign-face">
        <div className="sign-plate">
          <Dialog.Title className={title.length > 24 ? "sign-long" : undefined}>{title}</Dialog.Title>
          <div className="flex shrink-0 gap-2">
            {onBack && <button type="button" className="key" onClick={onBack}>Back</button>}
            <Dialog.Close className="key" aria-label="Close">
              <span className="[@media(pointer:coarse)]:hidden">Esc</span><span className="hidden [@media(pointer:coarse)]:inline">Close</span>
            </Dialog.Close>
          </div>
        </div>
        <div className="sign-tiles" />
        <div className="sign-body" ref={words} tabIndex={0} role="group" aria-label={title}>
          <Dialog.Description className={about ? "sign-lead" : "sr-only"}>{about ?? title}</Dialog.Description>
          {children}
        </div>
        {actions && <div className="sign-actions">{actions}</div>}
      </div>
    </div>
  </div>
  );
};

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

/** What's for sale down on level 718. */
const MENUS: Record<string, { title: string; about: string; list: [string, string][] }> = {
  slice: { title: "$1 Slice", about: "Fold it, eat it, keep walking.", list: [["Plain slice", "$1"], ["Pepperoni", "$1.50"], ["Garlic knots, three of them", "$1"], ["Paper plate", "Free"], ["Second paper plate", "Don't push it"]] },
  deli: { title: "718 Deli", about: "Open all night. It's always night.", list: [["Bacon, egg and cheese", "$5"], ["Chopped cheese", "$8"], ["Iced coffee, any weather", "$3"], ["One loose battery", "$1"], ["The cat", "Not for sale"]] },
  bar: { title: "The Outlander Club", about: "Two drinks minimum. Nobody's counting.", list: [["Something blue", "Glows a little"], ["Something red", "Glows a lot"], ["The Podium Finish", "Half price if you backed the winner"], ["Water", "They'll look at you"], ["A quiet corner", "Ask upstairs"]] },
  green: { title: "High Time", about: "Licensed dispensary. 21 and over, all species.", list: [["Moon Moss", "Slow and floaty"], ["Quiet Elevator", "Good for long rides"], ["Sunday Laundry", "You will nap"], ["Snack Alarm", "See the pizza window"]] },
};
const Menu = ({ id }: { id: string }) => {
  const { title, about, list } = MENUS[id];
  return <Sign title={title} about={about}><ul className="sign-menu">{list.map(([a, b]) => <li key={a}><b>{a}</b><span>{b}</span></li>)}</ul></Sign>;
};

const Dealer = ({ onRethink }: { onRethink: () => void }) => {
  const [asked, setAsked] = useState(false);
  return (
    <Sign title="Someone in a very big coat" actions={asked
      ? <Dialog.Close className="sign-button main">Good luck</Dialog.Close>
      : <><button type="button" className="sign-button main" onClick={() => { setAsked(true); onRethink(); }}>Do you give receipts?</button><Dialog.Close className="sign-button">No thanks</Dialog.Close></>}>
      <p className="sign-line" aria-live="polite">{asked ? "Receipts? Nobody ever asked me that. My sister has a bakery with receipts. I'm going to go and call my sister." : "Psst. Glowcaps. Very fresh. Don't ask which ceiling."}</p>
    </Sign>
  );
};

const Jobs = () => {
  const [id, setId] = useState<string | null>(null);
  const picked = projects.find((p) => p.id === id);
  if (picked) return <ProjectSign project={picked} onBack={() => setId(null)} />;
  return (
    <Sign key="all" title="Wanted" about="Projects last seen in the area. Pick a poster.">
      <ul className="sign-posters">
        {projects.map((p) => <li key={p.id}><button type="button" onClick={() => setId(p.id)}><i>Wanted</i><PixelPicture src={p.image} w={40} h={28} {...fit(p)} /><b>{p.title}</b><small>For {p.technologies.slice(0, 2).join(" and ")}</small></button></li>)}
      </ul>
    </Sign>
  );
};

const Pit = ({ onBack }: { onBack: (side: 0 | 1) => void }) => (
  <Sign title="The pit" about="Two droids, five hits each. Who's your money on?" actions={<>
    <Dialog.Close className="sign-button main" onClick={() => onBack(0)}>Redline</Dialog.Close>
    <Dialog.Close className="sign-button teal" onClick={() => onBack(1)}>Bolts</Dialog.Close>
  </>}>
    <p>Redline is quick on its feet and swings a saw. Bolts rolls on treads and has one very heavy fist.</p>
  </Sign>
);

export type Deals = { onTravel: (id: StopId) => void; onRethink: () => void; onBack: (side: 0 | 1) => void };
const Words = ({ place, onTravel, onRethink, onBack }: { place: Place } & Deals) => {
  switch (place.kind) {
    case "board": return <Board />;
    case "experience": return <Sign title="Experience"><Entries list={experience} /></Sign>;
    case "about": return <About />;
    case "education": return <Sign title="Education"><Entries list={education} /></Sign>;
    case "contact": return <Contact />;
    case "belen": return (
      <Sign title="Belen volleyball court" about="Navy and gold, for my high school. The ball is there to be kicked around.">
        <Entries list={education.filter((e) => e.title.startsWith("Belen"))} />
      </Sign>
    );
    case "box": case "egg": return <Sign title={LINES[place.id].title}><p className="sign-line">{LINES[place.id].line}</p></Sign>;
    case "menu": return <Menu id={place.id} />;
    case "bounty": return <Jobs />;
    case "pit": return <Pit onBack={onBack} />;
    case "talk": return place.id === "dealer" ? <Dealer onRethink={onRethink} />
      : <Sign title="Someone in a diving helmet"><p className="sign-line">Somebody told me it floods down here. Any day now. Any day.</p></Sign>;
    case "train": return <Train here={place.id} onTravel={onTravel} />;
  }
};

/** Raises a signboard with the real content for whichever place the visitor opened. */
const PlacePanel = ({ place, found, onClose, ...deals }: { place: Place | null; found: number; onClose: () => void } & Deals) => {
  // The words stay up while the sign sinks away.
  const [shown, setShown] = useState(place);
  if (place && place !== shown) setShown(place);
  return (
    <Dialog.Root open={!!place} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40" />
        <Dialog.Content className={`city-ui sign ${shown?.kind === "box" || shown?.kind === "egg" || shown?.kind === "talk" ? "sign-short" : ""} ${shown?.egg ? "sign-egg" : ""}`}>
          <div className="sign-lamps" aria-hidden="true"><i /><i /></div>
          {shown?.egg && <p className="sign-found"><i aria-hidden="true" />Easter egg found: {found} of {EGGS.length}</p>}
          {shown && <Words key={shown.id} place={shown} {...deals} />}
          <div className="sign-posts" aria-hidden="true"><i /><i /></div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

export default PlacePanel;
