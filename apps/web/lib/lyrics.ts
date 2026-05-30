export type LyricLine = {
  time: number;
  text: string;
};

export type LyricFrame = {
  fullText: string;
  lineIndex: number;
  revealedText: string;
};

export type LyricGlyph = {
  character: string;
  isEmphasized: boolean;
};

const LRC_TIMESTAMP_PATTERN = /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
const PROTECTED_REVEAL_WORDS = new Set(["SUI"]);
const REVEAL_DURATION_RATIO = 0.7;
const EMPTY_LYRIC_FRAME: LyricFrame = {
  fullText: "",
  lineIndex: -1,
  revealedText: "",
};

function parseTimestamp(minutes: string, seconds: string, fraction = "") {
  const baseSeconds = Number(minutes) * 60 + Number(seconds);

  if (!fraction) {
    return baseSeconds;
  }

  return baseSeconds + Number(fraction.padEnd(3, "0").slice(0, 3)) / 1000;
}

export function parseLrc(lrc: string): LyricLine[] {
  const lines: LyricLine[] = [];

  for (const line of lrc.split(/\r?\n/)) {
    const matches = [...line.matchAll(LRC_TIMESTAMP_PATTERN)];

    if (matches.length === 0) {
      continue;
    }

    const text = line.replace(LRC_TIMESTAMP_PATTERN, "").trim();

    for (const match of matches) {
      lines.push({
        time: parseTimestamp(match[1], match[2], match[3]),
        text,
      });
    }
  }

  return lines.sort((first, second) => first.time - second.time);
}

function getCurrentLyricIndex(lyrics: LyricLine[], currentTime: number) {
  let low = 0;
  let high = lyrics.length - 1;
  let currentIndex = -1;

  while (low <= high) {
    const middle = Math.floor((low + high) / 2);

    if (lyrics[middle].time <= currentTime) {
      currentIndex = middle;
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }

  return currentIndex;
}

export function formatLyricText(text: string) {
  return text.toLocaleUpperCase("en-US");
}

export function getCurrentLyric(lyrics: LyricLine[], currentTime: number) {
  const currentIndex = getCurrentLyricIndex(lyrics, currentTime);

  return currentIndex >= 0 ? formatLyricText(lyrics[currentIndex].text) : "";
}

function splitRevealUnits(text: string) {
  const units: string[] = [];
  let currentIndex = 0;

  while (currentIndex < text.length) {
    const protectedWord = [...PROTECTED_REVEAL_WORDS].find((word) => {
      if (!text.startsWith(word, currentIndex)) {
        return false;
      }

      const nextCharacter = text[currentIndex + word.length];
      return !nextCharacter || !/[A-Z]/.test(nextCharacter);
    });

    if (protectedWord) {
      units.push(protectedWord);
      currentIndex += protectedWord.length;
      continue;
    }

    const [character] = Array.from(text.slice(currentIndex));
    units.push(character);
    currentIndex += character.length;
  }

  return units;
}

export function getLyricFrame(lyrics: LyricLine[], currentTime: number): LyricFrame {
  const currentIndex = getCurrentLyricIndex(lyrics, currentTime);

  if (currentIndex < 0) {
    return EMPTY_LYRIC_FRAME;
  }

  const currentLine = lyrics[currentIndex];
  const fullText = formatLyricText(currentLine.text);
  const revealUnits = splitRevealUnits(fullText);

  if (revealUnits.length === 0) {
    return {
      fullText,
      lineIndex: currentIndex,
      revealedText: "",
    };
  }

  const nextLine = lyrics[currentIndex + 1];
  const fallbackDuration = Math.max(revealUnits.length * 0.12, 1.8);
  const lineDuration = Math.max((nextLine?.time ?? currentLine.time + fallbackDuration) - currentLine.time, 0.4);
  const revealDuration = Math.max(lineDuration * REVEAL_DURATION_RATIO, 0.4);
  const elapsed = Math.max(0, currentTime - currentLine.time);
  const visibleCount = Math.min(revealUnits.length, Math.max(1, Math.floor((elapsed / revealDuration) * revealUnits.length) + 1));

  return {
    fullText,
    lineIndex: currentIndex,
    revealedText: revealUnits.slice(0, visibleCount).join(""),
  };
}

export function getRevealedLyric(lyrics: LyricLine[], currentTime: number) {
  return getLyricFrame(lyrics, currentTime).revealedText;
}

function getGlyphHash(text: string, index: number) {
  let hash = 2166136261;

  for (const character of `${text}:${index}`) {
    hash ^= character.codePointAt(0) ?? 0;
    hash = Math.imul(hash, 16777619);
  }

  return hash >>> 0;
}

export function buildLyricGlyphs(text: string): LyricGlyph[] {
  const glyphs = Array.from(text).map((character, index) => ({
    character,
    isEmphasized: character.trim().length > 0 && getGlyphHash(text, index) % 5 === 0,
  }));

  if (!glyphs.some((glyph) => glyph.isEmphasized)) {
    const fallbackIndex = glyphs.findIndex((glyph) => glyph.character.trim().length > 0);

    if (fallbackIndex >= 0) {
      glyphs[fallbackIndex] = {
        ...glyphs[fallbackIndex],
        isEmphasized: true,
      };
    }
  }

  return glyphs;
}
