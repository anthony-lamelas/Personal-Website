import { ArrowUpRight, Github, Instagram, Linkedin, Mail } from "lucide-react";
import Reveal from "@/components/Reveal";

const EMAIL = "anthony.lamelas23@gmail.com";

const XLogo = ({ size = 24 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

const links = [
  {
    icon: Linkedin,
    name: "LinkedIn",
    handle: "anthonylamelas",
    href: "https://www.linkedin.com/in/anthonylamelas/",
  },
  {
    icon: Github,
    name: "GitHub",
    handle: "anthony-lamelas",
    href: "https://github.com/anthony-lamelas",
  },
  {
    icon: XLogo,
    name: "X",
    handle: "@AnthonyLamelas",
    href: "https://x.com/AnthonyLamelas",
  },
  {
    icon: Instagram,
    name: "Instagram",
    handle: "@anthony__lamelas",
    href: "https://www.instagram.com/anthony__lamelas/",
  },
  {
    icon: Mail,
    name: "Email",
    handle: EMAIL,
    href: `mailto:${EMAIL}`,
  },
];

const Contact = () => (
  <div className="min-h-screen pt-16">
    <div className="mx-auto max-w-xl px-4 py-20">
      <Reveal className="mb-10 text-center">
        <p className="eyebrow mb-3">Let's connect</p>
        <h1 className="mb-6 font-display text-5xl font-bold text-cream">
          Contact Me
        </h1>
        <p className="text-xl text-sand-300 [text-wrap:balance]">
          Reach out about opportunities, questions, or just to say hello.
        </p>
      </Reveal>

      {/* The whole row is the link */}
      <Reveal>
        <ul className="divide-y divide-white/10 border-y border-white/10">
          {links.map(({ icon: Icon, name, handle, href }) => {
            const external = href.startsWith("http");
            return (
              <li key={name}>
                <a
                  href={href}
                  {...(external
                    ? { target: "_blank", rel: "noopener noreferrer" }
                    : {})}
                  className="group flex items-center gap-4 px-3 py-5 transition-colors hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-copper-400"
                >
                  <span className="flex-shrink-0 text-copper-400">
                    <Icon size={24} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-lg font-semibold text-cream">
                      {name}
                    </span>
                    <span className="block break-words text-sand-300">
                      {handle}
                    </span>
                  </span>
                  <span className="inline-flex flex-shrink-0 items-center gap-1 rounded-lg border border-copper-400/40 px-3 py-1.5 text-sm font-semibold text-copper-300 transition-colors group-hover:border-copper-500 group-hover:bg-copper-500 group-hover:text-ink">
                    Open
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </span>
                  {external && (
                    <span className="sr-only">(opens in a new tab)</span>
                  )}
                </a>
              </li>
            );
          })}
        </ul>
      </Reveal>
    </div>
  </div>
);

export default Contact;
