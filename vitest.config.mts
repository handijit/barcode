import { library } from "@handijitcom/config/vitest";

// The encoder runs in node; the jsdom suite (`*.dom.test.ts`) parses the generated SVG.
export default library();
