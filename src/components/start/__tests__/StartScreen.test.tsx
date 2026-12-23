import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Link, MemoryRouter, Route, Routes } from "react-router-dom";
import { SiteLayout } from "@/App";
import { setVisit, skyAt } from "../visit";

vi.mock("@/pages/City", () => ({ default: () => null }));

const open = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/city" element={<p>The city</p>} />
        <Route element={<SiteLayout />}>
          <Route path="/" element={<p>Home page</p>} />
          <Route path="/about" element={<Link to="/">Back home</Link>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
const choice = () => screen.queryByRole("button", { name: /regular website/i });

describe("the start screen", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // There is no canvas here, so the flight in is skipped and the choice shows at once.
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    setVisit("new");
  });
  afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

  it("greets a visit to the home page and holds the site back", () => {
    open("/");
    expect(choice()).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /enter the city\s*walk/i })).toHaveFocus();
    expect(screen.getByText("Home page").closest("[inert]")).not.toBeNull();
  });

  it("opens the regular site and doesn't come back this visit", () => {
    const { unmount } = open("/");
    fireEvent.click(choice()!);
    act(() => { vi.advanceTimersByTime(1000); });
    expect(choice()).toBeNull();
    expect(screen.getByText("Home page").closest("[inert]")).toBeNull();
    expect(document.documentElement.style.overflow).toBe("");
    unmount();
    open("/");
    expect(choice()).toBeNull();
  });

  it("goes to the city", () => {
    open("/");
    fireEvent.click(screen.getByRole("link", { name: /enter the city\s*walk/i }));
    expect(screen.getByText("The city")).toBeInTheDocument();
  });

  it("stays out of the way of links to other pages, even on the way home", () => {
    open("/about");
    expect(choice()).toBeNull();
    fireEvent.click(screen.getByText("Back home"));
    expect(screen.getByText("Home page")).toBeInTheDocument();
    expect(choice()).toBeNull();
  });

  it("is skipped by the city's link to the regular site", () => {
    open("/?site");
    expect(choice()).toBeNull();
  });

  it("matches the time of day", () => {
    expect([3, 7, 12, 18, 22].map(skyAt)).toEqual(["night", "sunset", "day", "sunset", "night"]);
  });
});
