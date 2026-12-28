// Tasty Gallery: the specimen vocabulary every page uses. The page shell (header, theme, sidebar, previous and next)
// belongs to the site layout. See gallery/README.md, "One specimen" and "Specs".
//   <Spec> one catalogued thing, in this order: heading and when to use, demo, states, views, specs.
//   <Stage> the live demo. <Views> what the demo hides, drawn as frames. <Meta> layout and tokens tables.
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { TooltipBounds } from "../../components/feedback/tooltip-bounds.js";
import { StateGrid, ContractTable, resolveToken } from "./state-grid.jsx";

const StatesContext = createContext(null);

// value: { [specId]: [contract, ...] }, from the page's states.jsx.
export function PageStates({ value, children }) {
  return <StatesContext.Provider value={value}>{children}</StatesContext.Provider>;
}

export function Section({ id, title, children }) {
  return (
    <section className="g-section" id={id}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

const flat = (children) => React.Children.toArray(children).flatMap((c) => (c && c.type === React.Fragment ? flat(c.props.children) : [c]));

export function Spec({ id, title, badges, when, children }) {
  const states = useContext(StatesContext);
  // A page whose specs appear after a fetch (Rules, Rules map) has no stage to start the hash entry, and the browser
  // found no target when it loaded, so the spec starts it too.
  useEffect(() => { startHashEntry(); }, []);
  const kids = flat(children);
  const metas = kids.filter((c) => c && c.type === Meta);
  const views = kids.filter((c) => c && c.type === Views);
  const demo = kids.filter((c) => !(c && (c.type === Meta || c.type === Views)));
  const grids = (states && id && states[id]) || [];
  return (
    <article className="spec" id={id} data-spec={id}>
      <div className="spec-head">
        <h3>{title}{badges}</h3>
        {when && <p className="when">{when}</p>}
      </div>
      {demo.length > 0 && <div className="spec-demo">{demo}</div>}
      {grids.length > 0 && (
        <>
          <div className="part-h">States</div>
          {grids.map((contract) => <StateGrid key={contract} contract={contract} />)}
        </>
      )}
      {views}
      {(metas.length > 0 || grids.length > 0) && (
        <>
          <div className="part-h">Specs</div>
          <div className="spec-tables">
            {metas}
            {grids.map((contract) => <ContractTable key={contract} contract={contract} />)}
          </div>
        </>
      )}
    </article>
  );
}

// A state the demo hides behind a tab, a fold or an open menu. The check does not click, so it reads these.
export function Views({ children }) {
  return (
    <>
      <div className="part-h">Views</div>
      <div className="fixed-views">{children}</div>
    </>
  );
}

// wide: the frame takes a whole row, for a view too wide to read in a grid cell.
export function View({ name, label, wide, children }) {
  return (
    <figure className="fixed-view" data-view={name} style={wide ? { gridColumn: "1 / -1" } : undefined}>
      <figcaption>{label || name}</figcaption>
      <div>{children}</div>
    </figure>
  );
}

// A page opened at #id, or a link to #id on the page, mounts every stage up to that id at once, then keeps the id at
// the top while those stages lay out. Mounting them only near the viewport let each one grow after the jump and push
// the id down. The hold checks the id's place every 150ms and puts it back when it moved. It ends when the id has stayed
// put for 600ms, after 5s, or at the reader's first wheel, touch, key or pointer press.
const hashListeners = new Set();
// A hash that does not decode (#%) names no target, so the page opens as it does without one.
const hashTarget = () => {
  let id = "";
  try { id = decodeURIComponent(window.location.hash.slice(1)); } catch (e) { return null; }
  return id ? document.getElementById(id) : null;
};
const upToTarget = (el, target) => !!target && (el === target || el.contains(target) || target.contains(el)
  || !!(el.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING));
let hashHold = null;
const HOLD_TICK = 150;
const HOLD_STILL = 4;
const HOLD_MAX = 5000;
function holdHashTarget() {
  if (hashHold) hashHold();
  const target = hashTarget();
  if (!target) return;
  let at = 0, still = 0;
  const place = () => { target.scrollIntoView({ block: "start", behavior: "instant" }); at = target.getBoundingClientRect().top; };
  const ends = ["wheel", "touchstart", "keydown", "pointerdown"];
  const tick = setInterval(() => {
    if (Math.abs(target.getBoundingClientRect().top - at) > 1) { place(); still = 0; } else if (++still >= HOLD_STILL) stop();
  }, HOLD_TICK);
  const cap = setTimeout(stop, HOLD_MAX);
  function stop() {
    clearInterval(tick); clearTimeout(cap);
    ends.forEach((e) => window.removeEventListener(e, stop, true));
    if (hashHold === stop) hashHold = null;
  }
  ends.forEach((e) => window.addEventListener(e, stop, { capture: true, passive: true }));
  hashHold = stop;
  place();
}
let hashStarted = false;
function startHashEntry() {
  if (hashStarted || typeof window === "undefined") return;
  hashStarted = true;
  window.addEventListener("hashchange", () => {
    hashListeners.forEach((f) => f());
    holdHashTarget();
  });
  if (window.location.hash) requestAnimationFrame(holdHashTarget);
}

// A live demo mounts once it scrolls near the viewport, so a page with many specimens renders a few stages at a time.
// With ?audit=1 every stage mounts at once and nothing else changes.
const LAZY_MARGIN = 700;
function useNearViewport(ref, eager) {
  const [shown, setShown] = useState(eager);
  useEffect(() => {
    if (shown) return undefined;
    const el = ref.current;
    if (!el) return undefined;
    if (new URLSearchParams(window.location.search).has("audit")) { setShown(true); return undefined; }
    startHashEntry();
    if (upToTarget(el, hashTarget())) { setShown(true); return undefined; }
    const near = () => {
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight || document.documentElement.clientHeight;
      return r.top < vh + LAZY_MARGIN && r.bottom > -LAZY_MARGIN;
    };
    if (near()) { setShown(true); return undefined; }
    let io = null;
    let last = 0;
    const onScroll = () => {
      const now = Date.now();
      if (now - last < 120) return;
      last = now;
      if (near()) { setShown(true); cleanup(); }
    };
    const onHash = () => { if (upToTarget(el, hashTarget())) { setShown(true); cleanup(); } };
    const cleanup = () => {
      if (io) io.disconnect();
      hashListeners.delete(onHash);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onScroll);
    };
    hashListeners.add(onHash);
    if (typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setShown(true); cleanup(); } }, { rootMargin: LAZY_MARGIN + "px 0px" });
      io.observe(el);
    }
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onScroll);
    return cleanup;
  }, [shown]);
  return shown;
}

const OverlayContext = createContext(null);

export function Stage({ variant = "", grid = false, children, style, eager = false, minHeight = 220 }) {
  const ref = useRef(null);
  // State, not the ref alone: a child's layout effect runs before the stage's ref is set, so the tooltips under it
  // take the box from a second render.
  const [box, setBox] = useState(null);
  const attach = useCallback((el) => { ref.current = el; setBox(el); }, []);
  const shown = useNearViewport(ref, eager);
  const [on, setOn] = useState(false);
  const [annotated, setAnnotated] = useState(false);
  const ctx = useRef({ on: false, register: () => setAnnotated(true) });
  ctx.current.on = on;
  const overlay = shown && (grid || annotated);
  return (
    <div ref={attach} className={"stage " + variant} data-stage-pending={shown ? undefined : ""} style={shown ? style : { ...style, minHeight }}>
      {overlay && (
        <button type="button" className="stage-overlay-toggle" aria-pressed={on} onClick={() => setOn(!on)}>Grid</button>
      )}
      {shown && (
        <OverlayContext.Provider value={{ ...ctx.current, on }}>
          {grid && on && <div className="gridover" />}
          <TooltipBounds.Provider value={box}>{children}</TooltipBounds.Provider>
        </OverlayContext.Provider>
      )}
    </div>
  );
}

// A dimension badge. It exists only while its stage's overlay is on, so it never sits in the DOM for the check.
export function AnnoTag({ style, children }) {
  const overlay = useContext(OverlayContext);
  useEffect(() => { if (overlay) overlay.register(); }, []);
  return overlay && overlay.on ? <span className="anno-tag" style={style}>{children}</span> : null;
}

export function Cluster({ label, children }) {
  return (
    <div className="cluster">
      {label && <span className="lbl">{label}</span>}
      <div className="row">{children}</div>
    </div>
  );
}

// Sources keep the full "--tasty-bg-app" so they stay searchable. The tables draw the bare name.
const bareTok = (s) => (typeof s === "string" ? s.replace(/--tasty-/g, "") : s);
const textOf = (node) => {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (node && node.props) return textOf(node.props.children);
  return "";
};
const bareNode = (node) => {
  if (typeof node === "string") return bareTok(node);
  if (Array.isArray(node)) return node.map((n, i) => <React.Fragment key={i}>{bareNode(n)}</React.Fragment>);
  if (node && node.props && node.props.children !== undefined) return React.cloneElement(node, undefined, bareNode(node.props.children));
  return node;
};

// The Token cell of a spec row: every token name in it reads mono, the words around it read the prose face.
const tokNode = (node) => {
  if (typeof node === "string") {
    const parts = node.split(/(--tasty-[\w-]+)/);
    return parts.length === 1 ? node : parts.map((p, i) => (i % 2 ? <span key={i} className="tok">{bareTok(p)}</span> : p));
  }
  if (Array.isArray(node)) return node.map((n, i) => <React.Fragment key={i}>{tokNode(n)}</React.Fragment>);
  if (node && node.props && node.props.className === "tok") return bareNode(node);
  if (node && node.props && node.props.children !== undefined) return React.cloneElement(node, undefined, tokNode(node.props.children));
  return node;
};

// A length token that is a calc() resolves through a measured width, so the table shows its px value.
function resolveLength(name) {
  const raw = resolveToken(name);
  if (!/calc\(/.test(raw)) return raw;
  const el = document.createElement("div");
  el.style.cssText = `position:absolute;visibility:hidden;width:var(--tasty-${name})`;
  document.body.appendChild(el);
  const px = getComputedStyle(el).width;
  el.remove();
  return px && px !== "auto" ? px : raw;
}

function ResolvedLength({ name }) {
  const [v, set] = useState("");
  useEffect(() => { set(resolveLength(name)); }, [name]);
  return <>{v}</>;
}

// specs: [[label, valueNode], ...]   tokens: [{ tok, use, color }]
// A spec row with a token shows it in the Token cell and its resolved value, mono, in the Value cell. A row with no
// token is a description, so its Value cell reads the prose face; token names and code inside a cell stay mono.
export function Meta({ specs, tokens }) {
  return (
    <>
      {specs && (
        <div className="spec-table" tabIndex={0}>
          <table>
            <thead><tr><th>Layout</th><th>Token</th><th>Value</th></tr></thead>
            <tbody>
              {specs.map(([k, v], i) => {
                const m = /--tasty-([\w-]+)/.exec(textOf(v));
                return (
                  <tr key={i}>
                    <td>{bareNode(k)}</td>
                    <td>{m ? tokNode(v) : null}</td>
                    <td className={m ? "m" : undefined}>{m ? <ResolvedLength name={m[1]} /> : bareNode(v)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {tokens && (
        <div className="spec-table" tabIndex={0}>
          <table>
            <thead><tr><th>Token</th><th>Use</th></tr></thead>
            <tbody>
              {tokens.map((t, i) => (
                <tr key={i}>
                  <td className="m" title={t.tok}>{t.color && <span className="sw" style={{ background: t.color }} />}{bareTok(t.tok)}</td>
                  <td className="d">{bareNode(t.use)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

export function Note({ children }) { return <p className="spec-note">{children}</p>; }
export function Do({ children }) { return <p className="do">{children}</p>; }
export function Dont({ children }) { return <p className="dont">{children}</p>; }

// Gallery-only inline glyph (2px stroke). Product UI uses <Icon name>. A string size such as
// "var(--tasty-icon-size-md)" goes to the CSS box, because the SVG width attribute cannot read a custom property.
export function GIcon({ d, size = 16, fill }) {
  const css = typeof size === "string";
  return (
    <svg width={css ? undefined : size} height={css ? undefined : size} viewBox="0 0 24 24" fill={fill || "none"}
      stroke={fill ? "none" : "currentColor"} strokeWidth="2" strokeLinecap="round"
      strokeLinejoin="round" style={css ? { display: "block", width: size, height: size } : { display: "block" }}>{d}</svg>
  );
}
