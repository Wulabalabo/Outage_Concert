import { describe, expect, it } from "vitest";
import { buildLyricGlyphs, formatLyricText, getCurrentLyric, getLyricFrame, getRevealedLyric, parseLrc } from "./lyrics";

describe("lyrics", () => {
  it("parses timestamped LRC lines while ignoring metadata", () => {
    expect(
      parseLrc(`
[ti: Song title]
[00:00.962] First line
[00:03.39] Second line
[01:05.004] Later line
`),
    ).toEqual([
      { time: 0.962, text: "First line" },
      { time: 3.39, text: "Second line" },
      { time: 65.004, text: "Later line" },
    ]);
  });

  it("returns the latest lyric at the current playback time", () => {
    const lyrics = [
      { time: 1, text: "First line" },
      { time: 4.5, text: "Second line" },
      { time: 8, text: "Third line" },
    ];

    expect(getCurrentLyric(lyrics, 0.5)).toBe("");
    expect(getCurrentLyric(lyrics, 4.5)).toBe("SECOND LINE");
    expect(getCurrentLyric(lyrics, 7)).toBe("SECOND LINE");
  });

  it("formats latin lyric text as uppercase while preserving other characters", () => {
    expect(formatLyricText("Sui outage 来了")).toBe("SUI OUTAGE 来了");
  });

  it("reveals the current lyric one character at a time before the next line", () => {
    const lyrics = [
      { time: 0, text: "abcd" },
      { time: 4, text: "next" },
    ];

    expect(getRevealedLyric(lyrics, -0.1)).toBe("");
    expect(getRevealedLyric(lyrics, 0)).toBe("A");
    expect(getRevealedLyric(lyrics, 0.7)).toBe("AB");
    expect(getRevealedLyric(lyrics, 2.8)).toBe("ABCD");
    expect(getRevealedLyric(lyrics, 4)).toBe("N");
  });

  it("reveals SUI as a whole word instead of letter by letter", () => {
    const lyrics = [
      { time: 0, text: "Sui outage" },
      { time: 4, text: "next" },
    ];

    expect(getRevealedLyric(lyrics, 0)).toBe("SUI");
    expect(getRevealedLyric(lyrics, 0.4)).not.toBe("SU");
  });

  it("returns lyric frame metadata for line changes", () => {
    const lyrics = [
      { time: 0, text: "first" },
      { time: 4, text: "second" },
    ];

    expect(getLyricFrame(lyrics, 4)).toMatchObject({
      fullText: "SECOND",
      lineIndex: 1,
      revealedText: "S",
    });
  });

  it("builds stable blue glyph emphasis", () => {
    const firstRun = buildLyricGlyphs("SUI OUTAGE FOREVER");
    const secondRun = buildLyricGlyphs("SUI OUTAGE FOREVER");

    expect(secondRun).toEqual(firstRun);
    expect(firstRun.some((glyph) => glyph.isEmphasized)).toBe(true);
    expect(firstRun.every((glyph) => glyph.character.length > 0)).toBe(true);
  });
});
