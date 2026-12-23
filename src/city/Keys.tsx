const Key = ({ children }: { children: string }) => <kbd className="cap">{children}</kbd>;

const Arrows = () => <span className="cap-pad" aria-label="W, A, S, D"><Key>W</Key><span><Key>A</Key><Key>S</Key><Key>D</Key></span></span>;

const MAIN = [
  { keys: <Arrows />, does: "Walk" },
  { keys: <><Key>Q</Key><Key>R</Key></>, does: "Turn view" },
  { keys: <Key>V</Key>, does: "Low view" },
  { keys: <Key>Shift</Key>, does: "Run or walk" },
  { keys: <Key>T</Key>, does: "Time" },
];

/** What the keys do, along the bottom until the visitor sets off. */
export const KeyStrip = () => (
  <ul className="key-strip">{MAIN.map(({ keys, does }) => <li key={does}><span className="cap-set">{keys}</span>{does}</li>)}</ul>
);

/** Every key, for looking up later. */
export const KeyList = ({ onClose }: { onClose: () => void }) => (
  <section className="key-list" aria-label="Controls">
    <header><h2>Controls</h2><button type="button" className="key" aria-label="Close controls" onClick={onClose}>H</button></header>
    <dl>
      {[
        { keys: <Arrows />, does: "Walk. The arrow keys work too, or click a spot" },
        { keys: <Key>Shift</Key>, does: "Switch between running and walking" },
        { keys: <><Key>Q</Key><Key>R</Key></>, does: "Turn the view" },
        { keys: <Key>V</Key>, does: "Lower or overhead view" },
        { keys: <><Key>+</Key><Key>-</Key></>, does: "Zoom, or scroll" },
        { keys: <Key>E</Key>, does: "Open what's near you, or get on a ride" },
        { keys: <Key>T</Key>, does: "Change the time of day" },
      ].map(({ keys, does }) => <div key={does}><dt className="cap-set">{keys}</dt><dd>{does}</dd></div>)}
    </dl>
  </section>
);
