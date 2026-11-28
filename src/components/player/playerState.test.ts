import { describe, expect, it } from "vitest";
import { initialPlayerState, playerReducer, type PlayerAction, type PlayerState } from "./playerState";

const run = (actions: PlayerAction[], count = 3, from: PlayerState = initialPlayerState) =>
  actions.reduce((s, a) => playerReducer(s, a, count), from);

describe("playerReducer", () => {
  it("plays through the sequence automatically and ends", () => {
    let s = run([{ type: "PLAY" }, { type: "READY" }]);
    expect(s).toMatchObject({ index: 0, status: "playing" });
    s = run([{ type: "ENDED" }, { type: "READY" }], 3, s);
    expect(s).toMatchObject({ index: 1, status: "playing" });
    s = run([{ type: "ENDED" }, { type: "ENDED" }], 3, s);
    expect(s).toMatchObject({ index: 2, status: "ended" });
  });
  it("pauses and resumes", () => {
    const s = run([{ type: "PLAY" }, { type: "READY" }, { type: "PAUSE" }]);
    expect(s.status).toBe("paused");
    expect(run([{ type: "PLAY" }], 3, s).status).toBe("playing");
  });
  it("replays the current clip and the whole sentence", () => {
    const s = run([{ type: "PLAY" }, { type: "READY" }, { type: "ENDED" }]);
    const r1 = run([{ type: "REPLAY_CURRENT" }], 3, s);
    expect(r1.index).toBe(1);
    expect(r1.nonce).toBeGreaterThan(s.nonce);
    expect(run([{ type: "REPLAY_ALL" }], 3, s).index).toBe(0);
    const ended = run([{ type: "ENDED" }, { type: "ENDED" }], 3, s);
    expect(run([{ type: "PLAY" }], 3, ended)).toMatchObject({ index: 0, status: "loading" });
  });
  it("seeks, steps and clamps", () => {
    expect(run([{ type: "SEEK", index: 9 }]).index).toBe(2);
    expect(run([{ type: "PREV" }]).index).toBe(0);
    expect(run([{ type: "NEXT" }, { type: "NEXT" }, { type: "NEXT" }]).index).toBe(2);
  });
  it("skips clips that fail to load and records them", () => {
    let s = run([{ type: "PLAY" }, { type: "ERROR", index: 0 }]);
    expect(s).toMatchObject({ index: 1, failed: [0] });
    s = run([{ type: "ERROR", index: 2 }, { type: "READY" }, { type: "ENDED" }], 3, s);
    expect(s).toMatchObject({ status: "ended", failed: [0, 2] });
    expect(run([{ type: "REPLAY_ALL" }], 3, s).index).toBe(1);
  });
  it("does not autoplay a WAITING event after pause", () => {
    const s = run([{ type: "PLAY" }, { type: "READY" }, { type: "PAUSE" }, { type: "WAITING" }]);
    expect(s.status).toBe("paused");
  });
  it("is inert with no clips", () => {
    expect(run([{ type: "PLAY" }], 0)).toEqual(initialPlayerState);
  });
});
