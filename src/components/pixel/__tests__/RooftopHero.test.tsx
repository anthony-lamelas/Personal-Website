import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";

const LOOP = 'img[src="/images/city/skyline-loop.webp"]';

/** Loads the hero as someone with the given motion setting would see it. */
const renderHero = async (reduceMotion: boolean) => {
  vi.resetModules();
  vi.doMock("framer-motion", () => ({ useReducedMotion: () => reduceMotion }));
  const { default: RooftopHero } = await import("../RooftopHero");
  return render(<RooftopHero />, { wrapper: MemoryRouter });
};

describe("RooftopHero", () => {
  afterEach(() => {
    vi.doUnmock("framer-motion");
    vi.useRealTimers();
  });

  it("introduces Anthony and links to the projects", async () => {
    await renderHero(false);

    expect(screen.getByRole("heading", { level: 1, name: "Hi, I'm Anthony Lamelas" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View my work" })).toHaveAttribute("href", "/projects");
  });

  it("plays the moving skyline by default", async () => {
    const { container } = await renderHero(false);

    expect(container.querySelector(LOOP)).toBeInTheDocument();
  });

  it("stays still for people who prefer reduced motion", async () => {
    const frames = vi.spyOn(window, "requestAnimationFrame");
    const { container } = await renderHero(true);

    expect(container.querySelector(LOOP)).not.toBeInTheDocument();
    expect(frames).not.toHaveBeenCalled();
    frames.mockRestore();
  });
});
