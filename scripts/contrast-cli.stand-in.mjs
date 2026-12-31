/**
 * A stand-in for playwright-core, for scripts/contrast-cli.test.mjs. The test starts check-contrast.mjs with
 * `--import` of a module that registers this file as a module hook, so "playwright-core" resolves here and no browser
 * starts. CONTRAST_CLI_STAND_IN picks what the browser does:
 * - finish: every call settles at once and a gallery page measures one row that passes, so the run finishes its measuring;
 * - finish-fail: as finish, but the one row is a mismatch, so the run finishes its measuring and fails;
 * - never-settles: the page grows on every sample even after all islands and stages are ready;
 * - stall-close-throws: a new context never settles, so the run stalls, and closing the browser throws at once, inside
 *   the timeout path.
 * It answers only the calls a `--gallery-only --page <key>` run makes.
 */

// The module hook: "playwright-core" is this file.
export function resolve(specifier, context, next) {
  if (specifier === "playwright-core") return { url: import.meta.url, shortCircuit: true };
  return next(specifier, context);
}

const mode = () => process.env.CONTRAST_CLI_STAND_IN;

// What one gallery page measures: a single passing row, and nothing else.
const GALLERY = {
  cells: 1, rows: [{ contract: "Stand-in", state: "rest", host: "base", part: "label", status: "ok" }], diagnostics: [],
  text: 1, svgs: 0, emptySvgs: 0, glyph: 0, inputs: 0, below: [], exemptUses: {}, badExempt: [], gradeNone: [],
  picture: 0, paintServer: 0, marks: 0, marksJudged: 0, marksPicture: 0, sideUnder: 0, sideUnknown: 0, sidePartial: [], hscroll: false,
};
const REST = {
  rows: [],
  scan: { text: 0, glyph: 0, inputs: 0, svgs: 0, pseudo: 0, paintServer: 0, sideUnder: 0, sideUnknown: 0, below: [], picture: [], badExempt: [], exemptUses: {}, gradeNone: {} },
};

// The row finish-fail measures in place of the passing one.
export const FAIL_ROW = { contract: "Stand-in", state: "rest", host: "base", part: "label", status: "mismatch", token: "text", expect: "#cdd6f4", got: "#000000", ground: "#1e1e2e" };

// The page answers each evaluate by the function it is given.
function evaluate(fn) {
  if (fn.name === "measureGallery") return mode() === "finish-fail" ? { ...GALLERY, rows: [FAIL_ROW] } : GALLERY;
  if (String(fn).includes("measureRows")) return REST;
  return undefined;
}

// A DOMSnapshot of a page without elements.
const NO_ELEMENTS = { documents: [{ nodes: { nodeType: [], nodeName: [], parentIndex: [] }, layout: { nodeIndex: [], paintOrders: [] } }], strings: [] };

function page() {
  let closed = false;
  let samples = 0;
  return {
    on() {},
    isClosed: () => closed,
    goto: async () => null,
    waitForLoadState: async () => {},
    waitForTimeout: () => new Promise((ok) => setImmediate(ok)),
    evaluate: async (fn) => {
      if (fn.name === "settleSample") {
        const n = mode() === "never-settles" ? ++samples : 1;
        return { pending: 0, elements: n, text: n, fonts: "loaded" };
      }
      return evaluate(fn);
    },
    addScriptTag: async () => {},
    context: () => ({ newCDPSession: async () => ({ send: async () => NO_ELEMENTS, detach: async () => {} }) }),
    close: async () => { closed = true; },
  };
}

function browser() {
  return {
    on() {},
    newContext: () => (mode() === "stall-close-throws" ? new Promise(() => {}) : Promise.resolve({
      addInitScript: async () => {},
      newPage: async () => page(),
      close: async () => {},
    })),
    close: () => {
      if (mode() === "stall-close-throws") throw new Error("stand-in: close throws");
      return Promise.resolve();
    },
  };
}

export const chromium = {
  executablePath: () => "",
  launch: async () => browser(),
};
