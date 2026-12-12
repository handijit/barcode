import { describe, expect, test } from "vitest";

import { toCode128Codewords } from "../lib/helpers/code128-codewords.helper";

const encode = (text: string): number[] => toCode128Codewords(text, "test");
const encodeGs1 = (text: string): number[] =>
  toCode128Codewords(text, "test", true);

// Hand-computed references: [description, text, start + data + check + stop].
const REFERENCES: ReadonlyArray<readonly [string, string, readonly number[]]> =
  [
    ["single printable character in set B", "1", [104, 17, 18, 106]],
    ["two digits fit one set C symbol", "12", [105, 12, 14, 106]],
    ["an even digit run starts in set C", "1234", [105, 12, 34, 82, 106]],
    ["six digits", "123456", [105, 12, 34, 56, 44, 106]],
    [
      "an odd digit run ends with a CODE B tail",
      "12345",
      [105, 12, 34, 100, 21, 54, 106],
    ],
    [
      "text then a trailing digit run switches to set C",
      "HI345678",
      [104, 40, 41, 99, 34, 56, 78, 68, 106],
    ],
    [
      "plain text stays in set B (Wikipedia PJJ123C)",
      "PJJ123C",
      [104, 48, 42, 42, 17, 18, 19, 35, 55, 106],
    ],
    [
      "six digits mid-text switch to C and back to B",
      "AB123456CD",
      [104, 33, 34, 99, 12, 34, 56, 100, 35, 36, 94, 106],
    ],
    [
      "four digits mid-text are not worth a switch",
      "AB1234CD",
      [104, 33, 34, 17, 18, 19, 20, 35, 36, 46, 106],
    ],
    [
      "a leading control character starts in set A",
      "\tAB",
      [103, 73, 33, 34, 35, 106],
    ],
    [
      "one control character inside text uses SHIFT",
      "a\tb",
      [104, 65, 98, 73, 66, 24, 106],
    ],
    [
      "one lowercase letter inside control data uses SHIFT",
      "\ta\t",
      [103, 73, 98, 65, 73, 35, 106],
    ],
    [
      "a control run after digits switches C to A",
      "1234\t\n",
      [105, 12, 34, 101, 73, 74, 17, 106],
    ],
    [
      "a digit run after control data switches A to C",
      "\t123456",
      [103, 73, 99, 12, 34, 56, 2, 106],
    ],
    [
      "lowercase text after control data switches A to B",
      "\t\nabcd",
      [103, 73, 74, 100, 65, 66, 67, 68, 32, 106],
    ],
    [
      "a control run after text switches B to A",
      "ab\t\n\r",
      [104, 65, 66, 101, 73, 74, 77, 80, 106],
    ],
    ["DEL is the last set B value", "\x7f", [104, 95, 96, 106]],
    ["NUL is set A value 64", "\0", [103, 64, 64, 106]],
    [
      "GS outside GS1 mode is a plain set A control character",
      "A\x1DB",
      [103, 33, 93, 34, 12, 106],
    ],
  ];

// GS1-128 references: [description, element string with GS separators, symbols].
const GS1_REFERENCES: ReadonlyArray<
  readonly [string, string, readonly number[]]
> = [
  [
    "a GTIN starts in set C right after FNC1 (GS1 General Specifications example)",
    "0109501101530008",
    [105, 102, 1, 9, 50, 11, 1, 53, 0, 8, 13, 106],
  ],
  [
    "GS ends a variable-length field as FNC1 in set B",
    "10ABC\x1D17270101",
    [105, 102, 10, 100, 33, 34, 35, 102, 99, 17, 27, 1, 1, 4, 106],
  ],
  ["a lone digit stays in set B", "1", [104, 102, 17, 34, 106]],
];

const SET_A = 0;
const SET_B = 1;
const SET_C = 2;

/** Independent decoder: walks the codewords as a scanner would and rebuilds the text. */
const decode = (codewords: readonly number[]): string => {
  let set = (codewords[0] as number) - 103;
  let shifted = false;
  let text = "";
  for (let i = 1; i < codewords.length - 2; i++) {
    const codeword = codewords[i] as number;
    const active = shifted ? (set === SET_A ? SET_B : SET_A) : set;
    shifted = false;
    if (active === SET_C && codeword < 100) {
      text += String(codeword).padStart(2, "0");
    } else if (codeword === 102) {
      text += "\x1D";
    } else if (active !== SET_C && codeword < 96) {
      const code =
        active === SET_A && codeword >= 64 ? codeword - 64 : codeword + 32;
      text += String.fromCharCode(code);
    } else if (codeword === 98) {
      shifted = true;
    } else if (codeword === 99) {
      set = SET_C;
    } else if (codeword === 100 && active !== SET_B) {
      set = SET_B;
    } else if (codeword === 101 && active !== SET_A) {
      set = SET_A;
    } else {
      throw new Error(`unexpected codeword ${codeword} in set ${active}`);
    }
  }
  return text;
};

const checksumOf = (codewords: readonly number[]): number => {
  let sum = codewords[0] as number;
  for (let i = 1; i < codewords.length - 2; i++) {
    sum += (codewords[i] as number) * i;
  }
  return sum % 103;
};

// Small deterministic PRNG so the property test is reproducible.
const makeRandom = (seed: number): (() => number) => {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
};

describe("toCode128Codewords", () => {
  test.each(REFERENCES)("should encode %s", (_, text, expected) => {
    expect(encode(text)).toEqual(expected);
  });

  test("should round-trip random ASCII through an independent decoder", () => {
    const random = makeRandom(42);
    const alphabets = ["0123456789", "ABCxyz09 ", "\t\n\x01Az19"];
    for (let round = 0; round < 500; round++) {
      const alphabet = alphabets[round % alphabets.length] as string;
      const length = 1 + Math.floor(random() * 24);
      let text = "";
      for (let i = 0; i < length; i++) {
        text += alphabet[Math.floor(random() * alphabet.length)];
      }
      const codewords = encode(text);
      expect(decode(codewords)).toBe(text);
      expect(codewords.at(-2)).toBe(checksumOf(codewords));
      expect(codewords.at(-1)).toBe(106);
    }
  });

  test.each(GS1_REFERENCES)(
    "should encode GS1-128: %s",
    (_, text, expected) => {
      expect(encodeGs1(text)).toEqual(expected);
    }
  );

  test("should round-trip random GS1 element strings, FNC1 first", () => {
    const random = makeRandom(7);
    const alphabet = "0123456789\x1DAZ-";
    for (let round = 0; round < 300; round++) {
      const length = 1 + Math.floor(random() * 30);
      let text = "";
      for (let i = 0; i < length; i++) {
        text += alphabet[Math.floor(random() * alphabet.length)];
      }
      const codewords = encodeGs1(text);
      expect(codewords[1]).toBe(102);
      expect(decode(codewords)).toBe(`\x1D${text}`);
      expect(codewords.at(-2)).toBe(checksumOf(codewords));
      // FNC1 costs one symbol in every set and, unlike a printable separator, keeps a set C run.
      expect(codewords.length).toBeLessThanOrEqual(
        encode(text.replaceAll("\x1D", "-")).length + 1
      );
    }
  });

  test("should encode every ASCII character", () => {
    const all = Array.from({ length: 128 }, (_, code) =>
      String.fromCharCode(code)
    ).join("");
    expect(decode(encode(all))).toBe(all);
  });

  test("should never be longer than pure set B plus shifts", () => {
    const text = "Order 2026-11-27 #000123456789 ok";
    // All printable, so pure set B needs one symbol per character.
    expect(encode(text).length - 3).toBeLessThan(text.length);
  });

  test("should throw a TypeError naming the non-ASCII character", () => {
    expect(() => encode("café")).toThrow(
      new TypeError(
        'test: "é" at index 3 is not ASCII; Code 128 encodes characters 0–127 only'
      )
    );
    expect(() => encode("a😀")).toThrow(/"😀" at index 1/);
  });

  test("should throw a TypeError for a non-string", () => {
    expect(() => encode(42 as never)).toThrow(
      new TypeError("test: expected a string, received number")
    );
    expect(() => encode(null as never)).toThrow(
      new TypeError("test: expected a string, received null")
    );
  });

  test("should throw a RangeError for an empty text", () => {
    expect(() => encode("")).toThrow(RangeError);
  });
});
