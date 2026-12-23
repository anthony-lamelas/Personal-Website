import { createPortal } from "react-dom";
import * as Menu from "@radix-ui/react-dropdown-menu";
import { DISTRICTS } from "./layout";
import "./city.css";

const SECTIONS = [{ id: "board", name: "Projects" }, { id: "experience", name: "Experience" }, { id: "about", name: "About" }, { id: "education", name: "Education" }, { id: "contact", name: "Contact" }];

/** The board along the top: click a section or a place and you're there. It sits beside the signs, so it still works while one is up. */
const TopBar = ({ open, onVisit }: { open?: string; onVisit: (id: string) => void }) => createPortal(
  <nav className="city-ui bar" aria-label="City">
    <button type="button" className="bar-name" title="Back to the landing pad" onClick={(e) => { e.currentTarget.blur(); onVisit("pad"); }}>Anthony Lamelas</button>
    {SECTIONS.map(({ id, name }) => (
      <button key={id} type="button" className="bar-item bar-wide" aria-current={open === id || undefined} onClick={(e) => { e.currentTarget.blur(); onVisit(id); }}>{name}</button>
    ))}
    <Menu.Root modal={false}>
      <Menu.Trigger className="bar-item bar-more"><span className="bar-wide">Places</span><span className="bar-narrow">Menu</span><i aria-hidden="true" /></Menu.Trigger>
      <Menu.Portal>
        {/* Keys pressed in the menu are for the menu, not for walking. */}
        <Menu.Content className="city-ui bar-menu" align="end" sideOffset={8} collisionPadding={12} onKeyDown={(e) => e.stopPropagation()} onCloseAutoFocus={(e) => { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur(); }}>
          <div className="bar-list">
            {SECTIONS.map(({ id, name }) => <Menu.Item key={id} className="sign-row bar-narrow" onSelect={() => onVisit(id)}><b>{name}</b></Menu.Item>)}
            {DISTRICTS.map(({ id, name, about }) => (
              <Menu.Item key={id} className="sign-row" onSelect={() => onVisit(id)}><span className="min-w-0"><b>{name}</b><small>{about}</small></span></Menu.Item>
            ))}
          </div>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  </nav>,
  document.body,
);

export default TopBar;
