// Android part: the input popup, for a short text entry such as a new tab name. It is the list popup's sibling: the same
// frame in the middle of the free area over a scrim, the same title row, the same tokens. An open on-screen keyboard
// stays open and is never pushed away; the popup centres in the area above it. A cramped area gets no special
// handling: the keyboard and the window are the user's.
//
// Drawn here, not taken from vendor/components, because its shape differs from the desktop Input and popup. Colors come
// from canon roles (the input and button roles, selection-bg with text-on-active). Sizes are the
// --tasty-android-popup-* tokens: the field is one row unit tall, and so is each button unless its label needs more.
import { ScrollLane } from "./list-popup.jsx";
import React, { createContext, useContext, useLayoutEffect, useRef, useState } from "react";

// Whether the buttons are stacked, and the system's text size as a factor, for the buttons inside PopupActions.
const Actions = createContext({ stacked: false, textScale: 1 });

// The field. value: its text. selected: the whole text is selected, as when the popup opens. caret: where the caret
// stands, "end" or none. The caret is the system's; the specimen only marks its place.
export function PopupField({ value, placeholder, selected, caret, focused = true }) {
  const empty = !value;
  return (
    <div role="textbox" aria-label={placeholder} aria-readonly="true"
      style={{ boxSizing: "border-box", height: "var(--tasty-android-popup-row-height)", display: "flex", alignItems: "center", padding: "0 var(--tasty-input-padding-x)",
        background: "var(--tasty-input-bg)", color: "var(--tasty-input-fg)", fontSize: "var(--tasty-android-popup-font-size)", borderRadius: "var(--tasty-input-radius)",
        border: `var(--tasty-border-width) solid ${focused ? "var(--tasty-input-border-focus)" : "var(--tasty-input-border)"}`,
        boxShadow: focused ? "0 0 0 var(--tasty-border-width) var(--tasty-input-border-focus)" : "none", overflow: "hidden", whiteSpace: "pre" }}>
      {empty && caret && <Caret />}
      {empty
        ? <span style={{ color: "var(--tasty-input-placeholder)", overflow: "hidden", textOverflow: "ellipsis" }}>{placeholder}</span>
        : selected
          ? <span style={{ background: "var(--tasty-selection-bg)", color: "var(--tasty-text-on-active)" }}>{value}</span>
          : <span style={{ minWidth: 0, overflow: "hidden", direction: caret === "end" ? "rtl" : undefined, textAlign: "left" }}><bdi>{value}</bdi></span>}
      {!empty && caret === "end" && <Caret />}
    </div>
  );
}

function Caret() {
  return <span aria-hidden="true" style={{ flex: "none", width: "var(--tasty-selection-edge-width)", height: "1.2em", background: "var(--tasty-text-primary)" }} />;
}

// A button in the popup's action row. primary: the confirming action, filled. disabled: shown in place, not tappable.
// focused: keyboard focus, from Tab on a hardware keyboard. pressed: a finger on it. A label is never cut: one wider than
// the button wraps between words, and the button grows past the row unit.
export function PopupButton({ label, primary, disabled, focused, pressed }) {
  const { stacked, textScale } = useContext(Actions);
  const fill = disabled && primary ? "var(--tasty-state-disabled-fill)" : primary ? "var(--tasty-button-primary-bg)" : "transparent";
  const ink = disabled ? "var(--tasty-state-disabled-fg)" : primary ? "var(--tasty-button-primary-fg)" : "var(--tasty-text-primary)";
  return (
    <span role="button" aria-disabled={disabled || undefined} {...(disabled ? { "data-ink-grade": "none", "data-ink-why": "disabled" } : null)}
      style={{ position: "relative", flex: "none", boxSizing: "border-box", minHeight: "var(--tasty-android-popup-row-height)", display: "inline-flex", alignItems: "center", justifyContent: "center",
        padding: "var(--tasty-space-sm) var(--tasty-android-popup-padding-x)", borderRadius: "var(--tasty-radius)",
        fontSize: textScale === 1 ? "var(--tasty-android-popup-font-size)" : `calc(var(--tasty-android-popup-font-size) * ${textScale})`,
        lineHeight: "var(--tasty-line-height-ui)", textAlign: "center", whiteSpace: stacked ? "normal" : "nowrap", overflowWrap: "anywhere",
        fontWeight: "var(--tasty-font-weight-semibold)", background: fill, color: ink,
        border: `var(--tasty-border-width) solid ${disabled && primary ? "var(--tasty-state-disabled-border)" : "transparent"}`,
        outline: focused ? "var(--tasty-focus-ring-width) solid var(--tasty-border-focus)" : "none", outlineOffset: "var(--tasty-border-width)" }}>
      {label}
      {pressed && !disabled && <span aria-hidden="true" style={{ position: "absolute", inset: 0, borderRadius: "inherit", background: "var(--tasty-overlay-active)" }} />}
    </span>
  );
}

// The width the buttons need side by side, each label on one line, whether they are stacked now or not.
function rowWidth(row) {
  const kids = [...row.children];
  const widths = kids.map((el) => {
    const { width, whiteSpace } = el.style;
    el.style.width = "max-content";
    el.style.whiteSpace = "nowrap";
    const need = el.getBoundingClientRect().width;
    el.style.width = width;
    el.style.whiteSpace = whiteSpace;
    return need;
  });
  return widths.reduce((a, b) => a + b, 0) + Math.max(0, kids.length - 1) * parseFloat(getComputedStyle(row).rowGap);
}

// The popup's buttons, confirming one last. Side by side at the right while every label fits on one line; otherwise all of
// them are stacked, each as wide as the popup less its insets, in the reverse order, so the confirming one is on top.
// textScale: the system's text size as a factor, for a specimen. onStack reports a change between the two.
export function PopupActions({ children, textScale = 1, onStack }) {
  const row = useRef(null);
  const [stacked, setStacked] = useState(false);
  useLayoutEffect(() => {
    let live = true;
    const measure = () => { if (live && row.current) setStacked(rowWidth(row.current) > row.current.clientWidth); };
    measure();
    document.fonts?.ready.then(measure);
    return () => { live = false; };
  });
  useLayoutEffect(() => { if (onStack) onStack(stacked); }, [stacked]);
  return (
    <Actions.Provider value={{ stacked, textScale }}>
      <div ref={row} data-stacked={stacked || undefined} style={{ display: "flex", flexDirection: stacked ? "column-reverse" : "row", justifyContent: "flex-end", gap: "var(--tasty-space-sm)" }}>{children}</div>
    </Actions.Provider>
  );
}

// Where a popup too tall for its area may end and rest, so that no line of text and no button is ever cut. room: the height
// left for the words and the buttons. height: the most whole lines and buttons that fit in it. tail: the empty room under
// the last button that lets the end of the scroll rest on the top of a line or a button.
function wholeParts(inner, room, tailNow) {
  const zero = inner.getBoundingClientRect().top - inner.scrollTop;
  const parts = [...inner.querySelectorAll("[role=button]")].map((b) => b.getBoundingClientRect());
  const walk = document.createTreeWalker(inner, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (n.parentElement.closest("[role=button]")) continue;
    const range = document.createRange();
    range.selectNodeContents(n);
    parts.push(...range.getClientRects());
  }
  const bottoms = parts.map((r) => Math.round(r.bottom - zero)).filter((b) => b <= room);
  const height = bottoms.length ? Math.max(...bottoms) : room;
  const end = inner.scrollHeight - tailNow - height;
  const tops = parts.map((r) => Math.round(r.top - zero)).filter((t) => t >= end);
  return { height, tail: tops.length ? Math.min(...tops) - end : 0 };
}

const px = (el, name) => parseFloat(getComputedStyle(el).getPropertyValue(name));

// The popup over a window. under: the app window's content, inert under the scrim. keyboard: the height of an open
// on-screen keyboard in px, or 0. children: the field. actions: the buttons, as PopupActions lays them out.
// expanded: for the gallery, let the frame grow when the popup is taller than the free area. onFit reports whether
// the popup fits the frame's real free height: { fits }.
// wide: the popup may be android-popup-wide-width wide, for three buttons that should stand in a row where the window
// has the width. scroll: in an area too short for the popup, the words and the buttons scroll under the title as one, with
// the scroll lane, and no line and no button is cut where they rest; scrollTo is where they stand, in px.
export function InputPopup({ title, children, actions, under, keyboard = 0, expanded = false, onFit, wide = false, scroll = false, scrollTo = 0 }) {
  const area = useRef(null);
  const frame = useRef(null);
  const [grow, setGrow] = useState(0);
  const [stacked, setStacked] = useState(false);
  const content = useRef(null);
  const [cut, setCut] = useState(null);
  const [at, setAt] = useState({ top: 0, max: 0 });
  useLayoutEffect(() => {
    if (!cut) return;
    const el = content.current;
    el.scrollTop = scrollTo;
    setAt({ top: el.scrollTop, max: el.scrollHeight - el.clientHeight });
  }, [cut, scrollTo, stacked]);
  useLayoutEffect(() => {
    const inner = content.current;
    const need = frame.current.offsetHeight - inner.clientHeight + inner.scrollHeight - (cut ? cut.tail : 0) + 2 * px(area.current, "--tasty-android-popup-margin");
    const free = area.current.clientHeight;
    if (onFit) onFit({ fits: need <= free });
    if (expanded && need > free) setGrow(need);
    if (scroll) {
      const tail = cut ? cut.tail : 0;
      const next = need > free ? wholeParts(inner, inner.scrollHeight - tail - (need - free), tail) : null;
      setCut(next);
    }
  // The lane narrows the words, so the popup is measured once more when the lane comes or goes, and not after that.
  }, [keyboard, expanded, stacked, cut !== null]);
  return (
    <div style={{ position: "relative", flex: 1, height: grow ? undefined : "100%", display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <div ref={area} style={{ position: "relative", flex: grow ? "none" : 1, minHeight: 0, height: grow ? `${grow}px` : undefined }}>
        <div data-audit-exempt="under-scrim" style={{ position: "absolute", inset: 0, overflow: "hidden" }}>{under}</div>
        <div style={{ position: "absolute", inset: 0, background: "var(--tasty-scrim-bg)", display: "flex", alignItems: "center", justifyContent: "center",
          padding: "var(--tasty-android-popup-margin)", boxSizing: "border-box" }}>
          <div ref={frame} role="dialog" aria-label={title} style={{ width: "100%", maxWidth: `var(--tasty-android-popup-${wide ? "wide" : "max"}-width)`, flex: "none", display: "flex", flexDirection: "column",
            background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", boxShadow: "var(--tasty-shadow-modal)",
            fontFamily: "var(--tasty-font-ui)", overflow: "hidden" }}>
            <div style={{ flex: "none", boxSizing: "border-box", height: "var(--tasty-android-popup-title-height)", display: "flex", alignItems: "center", padding: "0 var(--tasty-android-popup-padding-x)",
              fontSize: "var(--tasty-android-popup-font-size)", fontWeight: "var(--tasty-font-weight-semibold)", color: "var(--tasty-text-primary)", borderBottom: "var(--tasty-border-width) solid var(--tasty-menu-separator)" }}>
              <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{title}</span>
            </div>
            <div style={{ display: "flex", flex: "none" }}>
              <div ref={content} style={{ flex: 1, minWidth: 0, height: cut ? `${cut.height}px` : undefined, overflowY: cut ? "auto" : undefined, scrollbarWidth: "none" }}>
                <div style={{ padding: "var(--tasty-android-popup-padding-x) var(--tasty-android-popup-padding-x) 0" }}>{children}</div>
                <div style={{ padding: "var(--tasty-android-popup-padding-x)" }}><PopupActions onStack={setStacked}>{actions}</PopupActions></div>
                {cut && <div style={{ height: `${cut.tail}px` }} />}
              </div>
              {cut && <ScrollLane above={at.top > 1} below={at.top < at.max - 1} share={cut.height / (cut.height + at.max)} at={at.max ? at.top / at.max : 0} />}
            </div>
          </div>
        </div>
      </div>
      {keyboard > 0 && (
        // A stand-in for the system keyboard, which Tasty does not draw. It marks the space the popup leaves alone.
        <div style={{ flex: "none", height: `${keyboard}px`, display: "flex", alignItems: "center", justifyContent: "center", boxSizing: "border-box",
          background: "var(--tasty-bg-sidebar)", border: "var(--tasty-border-width) dashed var(--tasty-border-control)",
          fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-secondary)" }}>On-screen keyboard, stays open</div>
      )}
    </div>
  );
}
