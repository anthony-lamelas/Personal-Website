interface SectionHeadingProps {
  icon: "experience" | "projects" | "coursework";
  children: string;
}

/** Section title beside its sign from the city. */
const SectionHeading = ({ icon, children }: SectionHeadingProps) => (
  <div className="mb-9 flex items-center gap-4">
    <img
      src={`/images/city/icon-${icon}.png`}
      alt=""
      width={60}
      height={60}
      className="pixelated h-[60px] w-[60px]"
    />
    <h2 className="font-display text-4xl font-semibold text-cream sm:text-5xl lg:text-6xl">
      {children}
    </h2>
  </div>
);

export default SectionHeading;
