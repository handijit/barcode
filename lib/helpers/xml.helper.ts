const XML_ENTITIES: ReadonlyMap<string, string> = new Map([
  ["&", "&amp;"],
  ["<", "&lt;"],
  [">", "&gt;"],
  ['"', "&quot;"],
  ["'", "&apos;"],
]);

// XML 1.0 "Char": anything else (NUL, most C0 controls, lone surrogates, U+FFFE/FFFF) makes the
// whole document unparseable, even as a character reference.
const isXmlChar = (codePoint: number): boolean =>
  codePoint === 0x09 ||
  codePoint === 0x0a ||
  codePoint === 0x0d ||
  (codePoint >= 0x20 && codePoint <= 0xd7ff) ||
  (codePoint >= 0xe000 && codePoint <= 0xfffd) ||
  codePoint >= 0x10000;

/** Escapes a value for XML text and attributes, dropping characters XML cannot carry. */
const escapeXml = (value: string): string => {
  let escaped = "";
  for (const character of value) {
    if (!isXmlChar(character.codePointAt(0) as number)) continue;
    escaped += XML_ENTITIES.get(character) ?? character;
  }
  return escaped;
};

export { escapeXml };
