import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { planTranslation } from "@/lib/translate/plan";
import { template, verifiedEntry } from "@/test/fixtures";
import { describeCameraError } from "./camera/cameraErrors";
import { SignPlayer } from "./player/SignPlayer";
import { PipelineStages } from "./speech/PipelineStages";
import { PlanView } from "./speech/PlanView";
import { GeneratedLabel, Toggle } from "./ui";

vi.mock("next/navigation", () => ({ usePathname: () => "/", useSearchParams: () => new URLSearchParams() }));

describe("PlanView", () => {
  it("labels unavailable segments in text (not colour only)", () => {
    render(<PlanView plan={planTranslation("Ertaga keling.", { entries: [], templates: [] })} />);
    expect(screen.getByText("Tarjima mavjud emas")).toBeInTheDocument();
    expect(screen.getByText("Qamrov: 0 / 2 soʻz")).toBeInTheDocument();
  });
  it("shows the expert gloss order and level for verified sequences", () => {
    const plan = planTranslation("Ismingiz nima?", {
      entries: [verifiedEntry("ism", "Ism", { aliases: ["ismingiz"] }), verifiedEntry("nima", "Nima")],
      templates: [template("t", ["ismingiz nima"], ["nima", "ism"])],
    });
    render(<PlanView plan={plan} />);
    expect(screen.getByText(/TEST_NIMA · TEST_ISM/)).toBeInTheDocument();
    expect(screen.getByText(/Tasdiqlangan ketma-ketlik · 2-daraja/)).toBeInTheDocument();
    expect(screen.getByText("Savol")).toBeInTheDocument();
  });
  it("reports automatic transcript corrections", () => {
    render(<PlanView plan={planTranslation("rahmad", { entries: [], templates: [] })} />);
    expect(screen.getByText("«rahmad» → «rahmat»")).toBeInTheDocument();
  });
});

describe("PipelineStages", () => {
  it("exposes each stage state to screen readers", () => {
    render(<PipelineStages states={["done", "done", "done", "blocked", "blocked"]} />);
    expect(screen.getByLabelText("4. Imo-ishora ketma-ketligi: mavjud emas")).toBeInTheDocument();
    expect(screen.getByLabelText("1. Nutqni aniqlash: bajarildi")).toBeInTheDocument();
  });
});

describe("SignPlayer", () => {
  it("renders captions, timeline and speed controls", async () => {
    const items = ["Salom", "Rahmat"].map((label, i) => ({ key: `k${i}`, src: `/c${i}.mp4`, label, gloss: `G${i}`, segment: 0, attribution: "Test" }));
    render(<SignPlayer items={items} segments={[{ title: "salom rahmat", kindLabel: "Alohida belgi" }]} caption="Salom rahmat." />);
    expect(screen.getByTestId("player-caption")).toHaveTextContent("Salom");
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByRole("group", { name: "Ijro tezligi" })).toBeInTheDocument();
    const half = screen.getByRole("button", { name: "0.5×" });
    await userEvent.click(half);
    expect(half).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(screen.getByRole("button", { name: "Rahmat" }));
    expect(screen.getByTestId("player-caption")).toHaveTextContent("Rahmat");
  });
});

describe("GeneratedLabel", () => {
  it("labels AI and rule-based output differently", () => {
    const { rerender } = render(<GeneratedLabel source="ai" model="m" />);
    expect(screen.getByText(/AI yaratgan/)).toBeInTheDocument();
    rerender(<GeneratedLabel source="rules" />);
    expect(screen.getByText("Qoida asosida (AI emas)")).toBeInTheDocument();
  });
});

describe("Toggle", () => {
  it("is a keyboard-operable switch", async () => {
    const onChange = vi.fn();
    render(<Toggle id="t" label="Tarix" checked={false} onChange={onChange} />);
    const sw = screen.getByRole("switch", { name: /Tarix/ });
    sw.focus();
    await userEvent.keyboard("{Enter}");
    expect(onChange).toHaveBeenCalledWith(true);
  });
});

describe("describeCameraError", () => {
  it.each([
    [{ name: "NotAllowedError" }, "denied"],
    [{ name: "NotFoundError" }, "notfound"],
    [{ name: "NotReadableError" }, "busy"],
    [new Error("x"), "unknown"],
  ])("maps %j → %s", (err, kind) => {
    expect(describeCameraError(err).kind).toBe(kind);
  });
  it("reports insecure context first", () => {
    expect(describeCameraError(null, { secure: false }).kind).toBe("insecure");
  });
});
