// Android part: the input popup, for a short text entry such as a new tab name. It is the list popup's sibling: the same
// frame in the middle of the free area over a scrim, the same title row, the same tokens. An open on-screen keyboard
// stays open and is never pushed away; the popup centres in the area above it. In an area too short for a popup with a
// field, parts give way in the order fitField has, so that the field and the reason under it stay in view: a user whose
// name is not taken can always read why.
//
// Drawn here, not taken from vendor/components, because its shape differs from the desktop Input and popup. Colors come
// from canon roles (the input and button roles, selection-bg with text-on-active). Sizes are the
// --tasty-android-popup-* tokens: the field is one row unit tall, and so is each button unless its label needs more.
import { ScrollLane } from "./list-popup.jsx";
import { pressable } from "./press.js";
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
export function PopupButton({ label, primary, disabled, focused, pressed, onPress }) {
  const { stacked, textScale } = useContext(Actions);
  const fill = disabled && primary ? "var(--tasty-state-disabled-fill)" : primary ? "var(--tasty-button-primary-bg)" : "transparent";
  const ink = disabled ? "var(--tasty-state-disabled-fg)" : primary ? "var(--tasty-button-primary-fg)" : "var(--tasty-text-primary)";
  return (
    <span role="button" {...pressable(onPress, disabled)} aria-disabled={disabled || undefined} {...(disabled ? { "data-ink-grade": "none", "data-ink-why": "disabled" } : null)}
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

// Where a popup too tall for its area ends, so that no line of text, no field and no button is cut where it opens and at the
// end of the scroll. The height stays as it is in between, where a part may be cut when no place near shows only whole ones. room: the height
// left for the words and the buttons. height: the most whole lines and buttons that fit in it. tail: the empty room under
// the last button that lets the end of the scroll rest on the top of a line or a button.
// The field counts as one part. pad: room to keep under the last whole part, for a popup with a field, as far as the next
// part leaves it. from: where the scroll stands when the popup opens.
function wholeParts(inner, room, tailNow, pad = 0, from = 0) {
  const zero = inner.getBoundingClientRect().top - inner.scrollTop;
  const parts = [...inner.querySelectorAll("[role=button], [role=textbox]")].map((b) => b.getBoundingClientRect());
  const walk = document.createTreeWalker(inner, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (n.parentElement.closest("[role=button], [role=textbox]")) continue;
    const range = document.createRange();
    range.selectNodeContents(n);
    parts.push(...range.getClientRects());
  }
  const bottoms = parts.map((r) => Math.round(r.bottom - zero - from)).filter((b) => b > 0 && b <= room);
  const last = Math.max(...bottoms);
  const next = Math.min(...parts.map((r) => Math.round(r.top - zero - from)).filter((t) => t >= last));
  const height = bottoms.length ? Math.min(room, last + Math.min(pad, next - last)) : room;
  const end = inner.scrollHeight - tailNow - height;
  if (pad && !parts.some((r) => r.top - zero < end && r.bottom - zero > end)) return { height, tail: 0 };
  const tops = parts.map((r) => Math.round(r.top - zero)).filter((t) => t >= end);
  return { height, tail: tops.length ? Math.min(...tops) - end : 0 };
}

// How a popup with a field stands in an area of the height free. It goes by the height alone, with or without an on-screen
// keyboard. These give way in turn, and only as far as the popup needs: the margin over and under it; the insets over the
// words, between the words and the buttons, and under the buttons, down to tight; then the title row. What gave way
// before the title comes back as far as there is room once the title is gone. When it still does not fit, the words, the
// field and the buttons scroll as one, with the lane. words: the height of what stands over the buttons: the field, the
// reason under it, and any words above it. buttons: that of the buttons, in a row or stacked. The insets at the sides stay.
export function fitField({ free, words, buttons, title, margin, border, inset, tight }) {
  const room = free - 2 * border - words - buttons;
  for (const head of [title, 0]) {
    const left = room - head;
    if (left >= 3 * inset) return { title: head > 0, inset, margin: Math.min(margin, Math.floor((left - 3 * inset) / 2)), scroll: false };
    if (left >= 3 * tight) return { title: head > 0, inset: Math.floor(left / 3), margin: 0, scroll: false };
  }
  return { title: false, inset: tight, margin: 0, scroll: true };
}

// Where a popup with a field that scrolls opens, for a view of the height room: at the top, or just far enough down that
// the field and the reason under it are whole in view. The inset over the field scrolls away too, so the field is whole for
// as long as the view is as tall as it. When both do not fit, the field is at the top.
function opensAt(words, inset, room) {
  const field = words.querySelector("[role=textbox]");
  const top = field ? field.getBoundingClientRect().top - words.getBoundingClientRect().top : 0;
  return Math.max(0, Math.min(inset + top, inset + words.offsetHeight - room));
}

const px = (el, name) => parseFloat(getComputedStyle(el).getPropertyValue(name));

// The popup over a window. under: the app window's content, inert under the scrim. keyboard: the height of an open
// on-screen keyboard in px, or 0. children: the field. actions: the buttons, as PopupActions lays them out.
// expanded: for the gallery, let the frame grow when the popup is taller than the free area. onFit reports whether
// the popup fits the frame's real free height: { fits }.
// wide: the popup may be android-popup-wide-width wide, for three buttons that should stand in a row where the window
// has the width. scroll: in an area too short for the popup, the words and the buttons scroll under the title as one, with
// the scroll lane, and no line and no button is cut where it opens and at the end; scrollTo is where they stand, in px.
// short: draw what the app does with a popup that has a field in the frame's real height (fitField). Without scrollTo it
// stands where the app opens it: at the top, or just far enough down that the field and its reason are in view.
export function InputPopup({ title, children, actions, under, keyboard = 0, expanded = false, onFit, wide = false, scroll: scrolls = false, short = false, scrollTo }) {
  const words = useRef(null);
  const buttons = useRef(null);
  const [stand, setStand] = useState(null);
  const scroll = scrolls || Boolean(stand?.scroll);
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
    el.scrollTop = scrollTo ?? cut.from;
    setAt({ top: el.scrollTop, max: el.scrollHeight - el.clientHeight });
  }, [cut, scrollTo, stacked]);
  useLayoutEffect(() => {
    if (!short) return;
    const el = area.current;
    setStand(fitField({ free: el.clientHeight, words: words.current.offsetHeight, buttons: buttons.current.offsetHeight, title: px(el, "--tasty-android-popup-title-height"),
      margin: px(el, "--tasty-android-popup-margin"), border: px(el, "--tasty-border-width"), inset: px(el, "--tasty-android-popup-padding-x"), tight: px(el, "--tasty-space-xs") }));
  }, [short, keyboard, stacked]);
  useLayoutEffect(() => {
    if (short && !stand) return;
    const inner = content.current;
    const need = frame.current.offsetHeight - inner.clientHeight + inner.scrollHeight - (cut ? cut.tail : 0) + 2 * (stand ? stand.margin : px(area.current, "--tasty-android-popup-margin"));
    const free = area.current.clientHeight;
    if (onFit) onFit({ fits: need <= free });
    if (expanded && need > free) setGrow(need);
    if (scroll) {
      const tail = cut ? cut.tail : 0;
      const room = inner.scrollHeight - tail - (need - free);
      const from = stand ? opensAt(words.current, stand.inset, room) : 0;
      setCut(need > free ? { ...wholeParts(inner, room, tail, stand ? stand.inset : 0, from), from } : null);
    }
  // The lane narrows the words, so the popup is measured once more when the lane comes or goes, and not after that.
  }, [keyboard, expanded, stacked, stand, cut !== null]);
  const inset = stand ? `${stand.inset}px` : "var(--tasty-android-popup-padding-x)";
  return (
    <div style={{ position: "relative", flex: 1, height: grow ? undefined : "100%", display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <div ref={area} style={{ position: "relative", flex: grow ? "none" : 1, minHeight: 0, height: grow ? `${grow}px` : undefined }}>
        <div data-audit-exempt="under-scrim" style={{ position: "absolute", inset: 0, overflow: "hidden" }}>{under}</div>
        <div style={{ position: "absolute", inset: 0, background: "var(--tasty-scrim-bg)", display: "flex", alignItems: "center", justifyContent: "center",
          padding: stand ? `${stand.margin}px var(--tasty-android-popup-margin)` : "var(--tasty-android-popup-margin)", boxSizing: "border-box" }}>
          <div ref={frame} role="dialog" aria-label={title} style={{ width: "100%", maxWidth: `var(--tasty-android-popup-${wide ? "wide" : "max"}-width)`, flex: "none", display: "flex", flexDirection: "column",
            background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", boxShadow: "var(--tasty-shadow-modal)",
            fontFamily: "var(--tasty-font-ui)", overflow: "hidden" }}>
            {(!stand || stand.title) && <div style={{ flex: "none", boxSizing: "border-box", height: "var(--tasty-android-popup-title-height)", display: "flex", alignItems: "center", padding: "0 var(--tasty-android-popup-padding-x)",
              fontSize: "var(--tasty-android-popup-font-size)", fontWeight: "var(--tasty-font-weight-semibold)", color: "var(--tasty-text-primary)", borderBottom: "var(--tasty-border-width) solid var(--tasty-menu-separator)" }}>
              <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{title}</span>
            </div>}
            <div style={{ display: "flex", flex: "none" }}>
              <div ref={content} style={{ flex: 1, minWidth: 0, height: cut ? `${cut.height}px` : undefined, overflowY: cut ? "auto" : undefined, scrollbarWidth: "none" }}>
                <div style={{ padding: `${inset} var(--tasty-android-popup-padding-x) 0` }}><div ref={words}>{children}</div></div>
                <div style={{ padding: `${inset} var(--tasty-android-popup-padding-x)` }}><div ref={buttons}><PopupActions onStack={setStacked}>{actions}</PopupActions></div></div>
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
