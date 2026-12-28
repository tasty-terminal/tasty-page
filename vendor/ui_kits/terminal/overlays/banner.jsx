import React from "react";
import { Button } from "../../../components/core/Button.jsx";
import { IconButton } from "../../../components/core/IconButton.jsx";
import { Kbd } from "../../../components/core/Kbd.jsx";
import { Tag } from "../../../components/core/Tag.jsx";
import { MenuItem } from "../../../components/navigation/MenuItem.jsx";
import { Icon } from "../chrome.jsx";
import { isCloseEscape, popupBorderColor, popupFocusAttr } from "./shared.jsx";

// Tasty UI kit — Banner: the 4th overlay family (Modal / Popup / Toast / Banner).
// A floating, top-anchored notice pinned to the top of a scope's content area
// (View / Workspace / Pane / Tab / Surface) — NEVER over the tab bar. Focus-less,
// consumes its own mouse, and unlike a Toast it can carry actions. Lifetime rule (2026-11-02):
// a banner with NO user action has a TTL and auto-dismisses; a banner WITH an action
// (button or ⋯ menu row) has no TTL. × is not an action. TTL shows a top-right countdown that flips to an X on hover (and pauses while hovered
// or backgrounded). Mouse-capture always has its ⋯ (2026-11-03 — also with an unknown program name, where
// the menu shows its rows disabled), so it has no TTL under the normal rule; no exception. One banner shown per scope; the rest wait in a queue (max 5).
// Mirrors the proposed tasty-terminal/tasty Banner manager. Standalone preview: banner.html



const bic = {
  mouse: <Icon name="mouse" size={16} />,
  check: <Icon name="check" size={16} />,
  warn: <Icon name="alertTriangle" size={16} />,
  x: <Icon name="close" size={14} />,
  more: <Icon name="more" size={14} />,
  bell: <Icon name="bell" />,
};

// ── the shared shell (frame only — every banner composes this) ──────────
function BannerShell({ recessed, zIndex, children }) {
  return (
    <div style={{ width: "100%", position: "relative", zIndex,
      background: "var(--tasty-banner-bg)", color: "var(--tasty-banner-fg)",
      border: "var(--tasty-border-width) solid var(--tasty-banner-border)",
      borderRadius: "var(--tasty-banner-radius)", boxShadow: "var(--tasty-banner-shadow)",
      opacity: recessed ? "var(--tasty-banner-recessed-opacity)" : 1,
      transition: "opacity var(--tasty-banner-fade) var(--tasty-ease-ui)" }}>
      {children}
    </div>
  );
}

// top-right affordance — TTL countdown number ↔ X. The X reveals on banner
// hover for BOTH kinds; a TTL banner shows the seconds when not hovered. An open ⋯ menu is not hover: the X
// shows only while the pointer is on the card, as in the app (banner.rs draws the close button on banner_hovered alone).
function BannerDismiss({ ttl, bannerHover, backgrounded, onClose }) {
  const [n, setN] = React.useState(ttl || 0);
  React.useEffect(() => { setN(ttl || 0); }, [ttl]);
  const frozen = bannerHover || backgrounded;        // TTL stop conditions
  React.useEffect(() => {
    if (!ttl || frozen) return undefined;
    if (n <= 0) { const id = setTimeout(() => onClose && onClose(), 0); return () => clearTimeout(id); }
    const id = setTimeout(() => setN((x) => x - 1), 1000);
    return () => clearTimeout(id);
  }, [ttl, frozen, n]);
  return (
    <span style={{ width: "var(--tasty-size-24)", height: "var(--tasty-size-24)", flex: "none",
      display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
      {bannerHover
        ? <IconButton size="sm" aria-label="Dismiss" onClick={onClose}>{bic.x}</IconButton>
        : ttl
          ? <span style={{ fontFamily: "var(--tasty-banner-countdown-font)", fontSize: "var(--tasty-banner-countdown-font-size)",
              color: "var(--tasty-banner-countdown-fg)", fontVariantNumeric: "tabular-nums" }}>{n}</span>
          : null}
    </span>
  );
}

// ── the "more" (⋯) overflow menu — per-app opt-outs behind one trigger ──
// Lives in the affordance column, LEFT of the ×, same hover reveal rule; while its
// menu is open it stays drawn and lit with the pointer off the card, where the × hides. Rows are permanent Settings writes, so the copy says off /
// disable (never "pause"). The label's fixed text never truncates; the
// interpolated program name (mono) shrinks and ellipsises, so the menu stays
// between --tasty-banner-more-menu-min-width and -max-width in every locale.
// 2026-11-02 — prefix / {app} / suffix (en: prefix only; ko/ja: suffix only).
// The program name reads its own token pair, as the app does: banner-more-app-fg on a resting row, and
// banner-more-app-fg-hover on a hovered or keyboard-active row, the same ink as the fixed copy beside it (a row whose
// hover is held back by the menu's keys keeps the resting name too).
// The gallery's menu specimens use the same class, so the contrast check measures these tokens.
export const MORE_APP_CLASS = "tasty-banner-more-app";
const MORE_APP_CSS = `.${MORE_APP_CLASS} { color: var(--tasty-banner-more-app-fg); }
.tasty-menuitem:not(.tasty-menuitem--held):hover .${MORE_APP_CLASS}, .tasty-menuitem--active .${MORE_APP_CLASS} { color: var(--tasty-banner-more-app-fg-hover); }`;
export function MoreAppCss() { return <style>{MORE_APP_CSS}</style>; }
function MoreLabel({ text, app, after }) {
  return (
    <span style={{ display: "flex", minWidth: 0, whiteSpace: "nowrap" }}>
      <MoreAppCss />
      {text && <span style={{ flex: "none" }}>{text}</span>}
      <span title={app} className={MORE_APP_CLASS} style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis",
        fontFamily: "var(--tasty-banner-more-app-font)" }}>{app}</span>
      {after && <span style={{ flex: "none" }}>{after}</span>}
    </span>
  );
}

// The layout effect runs only in the browser; a server render (the gallery's static frames) takes the plain effect.
const useBeforePaint = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

// ── keys and focus for the open ⋯ menu, matched to the app (RULES.md "Popup focus") ──
// The menu opens holding the popup key focus and takes DOM focus, with no row active. Popup key ownership and widget
// focus are separate, as in the app: Tab and Shift+Tab move widget focus as usual, through the enabled rows and to
// the trigger or Dismiss (Dismiss only while the pointer is on the card), and the menu stays open and keeps the key focus (focused border, terminal unfocused).
// While the menu holds the key focus, the keyboard-active row is the row with widget focus, whether ↑↓ or Tab moved it
// there; Tab into a row of a menu that let the key focus go marks no row. Focus on the trigger,
// Dismiss or the menu box leaves no row active, and so does focus leaving the rows for anywhere else (a press on the
// tab bar takes it off the row): the menu stays open and only the row's mark goes. ↑↓ move focus over the enabled rows and ↵ runs the focused row.
// Disabled rows take no focus. The trigger and Dismiss draw their own rings. Esc with no modifier (isCloseEscape, as
// the app's popup basic Esc; Shift+Esc and the like close nothing) closes the menu while it holds the key focus, wherever
// widget focus is on the page, unless another handler already used that Esc (defaultPrevented: a layer over the menu that
// closes on Esc calls preventDefault, so one Esc closes one layer) or an input method is composing. The repeats of a held
// Esc close nothing and end here, so the press that closed a layer over the menu never goes on to close the menu. Focus in the card is
// let go, as the app's Esc releases the popup's key focus to the surface (escape_gate.rs); it does not move focus to the trigger. A row run that leaves the banner there gives focus back to
// the trigger while the column is shown (the card hovered); with the pointer off the card the column hides as the menu
// closes, and the focus is let go as on Esc.
// A press outside the menu box closes it only when it lands on the banner's surface, the trigger and the card included,
// as the app's popup layer does: the menu is a popup placed on the banner's surface (mouse_capture_menu.rs) that closes
// on an outside click, and a press closes it only when the press's scope path holds that surface (popup/press.rs
// outside_press, popup/route.rs path_at). A press anywhere else (the tab bar, outside the scope, another page control)
// leaves it open. As in the app, where the popup layer closes the menu on the press before the banner sees the click,
// the pointer click that press ends in on the trigger opens the menu again and gives it focus; a release off the
// trigger leaves it closed. Any other activation of the trigger (keyboard, click()) toggles at once. The focus a press
// gives stays. Focus never closes the menu: focus that leaves the card, or the OS window going inactive and coming
// back, leaves it open. The key focus is tracked apart from open, as in the app: a press that lands on no popup
// (the tab bar, outside the scope) takes the popup key focus away while the menu stays open (focus_node.rs
// take_press_snapshot and apply_press_target, popup/focus.rs focus_on_press), so the menu draws its unfocused border,
// the terminal under it paints focused, and ↑↓, ↵ and Esc no longer act on it. A press inside the menu box gives the
// key focus back (focus_on_press on the popup). keys is that ownership while open; hosts read it for the menu border
// and the terminal bed. The kit's host has one surface, so the app's first click into a surface whose key focus was
// elsewhere, which leaves the menu open, does not arise here.
// The surface is the nearest [data-banner-surface] around the trigger: the terminal area under the tab bar, which
// holds the banner. A host with no such element uses the card ([data-banner-card]) as the surface.
// Hosts spread rowProps(i) on each enabled row.
function useBannerMoreMenu({ open, setOpen, rowCount, onRun }) {
  const anchor = React.useRef(null);
  const menu = React.useRef(null);
  const back = React.useRef(false);
  const [kb, setKb] = React.useState(-1);
  // The hook tracks the key focus being let go, not held: an open menu holds it unless a press let it go, so the menu
  // holds it from the render that opens it, with no frame drawn unfocused. Closing, and every trigger activation, clear
  // the release, so the next open starts holding it.
  const [released, setReleasedState] = React.useState(false);
  const releasedRef = React.useRef(false);
  const setReleased = (v) => { releasedRef.current = v; setReleasedState(v); };
  const keys = open && !released;
  const trigger = () => (anchor.current ? anchor.current.querySelector('[aria-label="More options"]') : null);
  const rows = () => (menu.current ? [...menu.current.querySelectorAll("[data-more-row]")] : []);
  const close = (toTrigger) => { if (toTrigger) back.current = true; setOpen(false); };
  React.useEffect(() => {
    if (open) { if (menu.current) menu.current.focus(); return; }
    setReleased(false);
    setKb(-1);
    if (back.current) { back.current = false; const t = trigger(); if (t) t.focus(); }
  }, [open]);
  React.useEffect(() => {
    if (!open) return undefined;
    const card = anchor.current ? anchor.current.closest("[data-banner-card]") : null;
    const surface = (anchor.current && anchor.current.closest("[data-banner-surface]")) || card;
    const inCard = (el) => !!(card && el && card.contains(el));
    const onDown = (e) => {
      if (!menu.current) return;
      if (menu.current.contains(e.target)) { setReleased(false); return; }
      if (surface && surface.contains(e.target)) { setOpen(false); return; }
      setReleased(true);
    };
    const onKey = (e) => {
      if (e.defaultPrevented || e.isComposing || e.keyCode === 229) return;
      if (!isCloseEscape(e) || releasedRef.current) return;
      e.preventDefault(); e.stopPropagation();
      if (e.repeat) return;
      if (inCard(document.activeElement)) document.activeElement.blur();
      close(false);
    };
    const onIn = (e) => { if (!releasedRef.current) setKb(rows().indexOf(e.target)); };
    // widget focus leaving a row for anything but another row clears the active mark; the menu stays open
    const onOut = (e) => { if (rows().indexOf(e.relatedTarget) < 0) setKb(-1); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    if (card) { card.addEventListener("focusin", onIn); card.addEventListener("focusout", onOut); }
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      if (card) { card.removeEventListener("focusin", onIn); card.removeEventListener("focusout", onOut); }
    };
  }, [open]);
  const run = (i) => { close(onRun(i) !== false); };
  const triggerProps = {
    // Every click toggles. A press on the trigger that finds the menu open has already closed it (the document
    // mousedown above: on the surface, outside the menu box), so the pointer click that press ends in on the trigger opens it again,
    // and the open effect gives the menu focus. A release off the trigger makes no click on it, so the menu stays
    // closed. Keyboard and click() activations (detail 0) toggle the same way; the fresh-press rule in IconButton keeps
    // held or carried-over Enter and Space from making them. Each toggle reads the pending value (v => !v), so two
    // independent activations in one JS task toggle twice rather than both reading this render's open.
    onClick: () => { setReleased(false); setOpen((v) => !v); },
  };
  const menuProps = {
    ref: menu, tabIndex: -1,
    onKeyDown: (e) => {
      if (releasedRef.current) return;
      const list = rows();
      if (!list.length) return;
      const at = list.indexOf(document.activeElement);
      if (e.key === "ArrowDown") { e.preventDefault(); list[(at + 1) % list.length].focus(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); list[at <= 0 ? list.length - 1 : at - 1].focus(); }
      else if (e.key === "Enter" && at >= 0) { e.preventDefault(); run(at); }
    },
  };
  // an enabled row takes widget focus; its keyboard-active fill is the mark, so the row draws no outline of its own
  const rowProps = (i) => ({ tabIndex: 0, "data-more-row": i, style: { outline: "none" } });
  return { anchor, kb, keys, run, close, triggerProps, menuProps, rowProps };
}

function BannerMore({ app, open, setOpen, onAction, onKeys, hidden = false }) {
  const rowCount = app ? 2 : 0;
  // a row run returns focus to the trigger unless it closes the banner ("notice"); a hidden column lets that focus go
  const { anchor: wrap, kb, keys, run, triggerProps, menuProps, rowProps } = useBannerMoreMenu({ open, setOpen, rowCount,
    onRun: (i) => { const which = i === 0 ? "notice" : "capture"; onAction && onAction(which); return which !== "notice"; } });
  // before paint, so the host's terminal bed changes in the same frame as the menu's border
  useBeforePaint(() => { onKeys && onKeys(keys); }, [keys]);
  const act = (which) => run(which === "notice" ? 0 : 1);
  // 2026-11-03 — name unknown (remote mirror, before first poll, lookup failed): the actions exist but can't run.
  // Same two rows, disabled (no hover, no click, menu stays open, nothing saved, keyboard skips them),
  // worded without a name, under a non-interactive reason line. Not updated live if the name arrives while open.
  const known = !!app;
  return (
    <span ref={wrap} style={{ position: "relative", width: "var(--tasty-size-24)", height: "var(--tasty-size-24)", flex: "none",
      display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
      <IconButton size="sm" aria-label="More options" aria-expanded={open} active={open} {...triggerProps} {...(hidden ? { tabIndex: -1 } : null)}>{bic.more}</IconButton>
      {open && (
        // The open menu's border shows whether it holds key focus (surface scope; RULES.md "Popup focus").
        <div {...menuProps} role="menu" aria-label="Banner options" {...popupFocusAttr(keys)} style={{ position: "absolute", outline: "none",
          top: "calc(100% + var(--tasty-banner-more-menu-offset))", right: 0, zIndex: 3,
          minWidth: "var(--tasty-banner-more-menu-min-width)", maxWidth: "var(--tasty-banner-more-menu-max-width)",
          width: known ? "max-content" : "var(--tasty-banner-more-menu-max-width)", boxSizing: "border-box",
          background: "var(--tasty-banner-more-menu-bg)",
          border: `var(--tasty-border-width) solid ${popupBorderColor(keys)}`,
          borderRadius: "var(--tasty-banner-more-menu-radius)", padding: "var(--tasty-banner-more-menu-padding)",
          boxShadow: "var(--tasty-banner-more-menu-shadow)" }}>
          {known ? (<>
            <MenuItem icon={bic.bell} active={kb === 0} {...rowProps(0)} onClick={() => act("notice")}
              label={<MoreLabel text="Don't show again for " app={app} />} />
            <MenuItem icon={<Icon name="mouse" />} active={kb === 1} {...rowProps(1)} onClick={() => act("capture")}
              label={<MoreLabel text="Let Tasty handle clicks in " app={app} />} />
          </>) : (<>
            <div role="note" style={{ display: "flex", alignItems: "flex-start", gap: "var(--tasty-space-sm)",
              padding: "var(--tasty-space-xs) var(--tasty-space-md)", color: "var(--tasty-banner-more-reason-fg)",
              fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)" }}>
              <span style={{ display: "inline-flex", flex: "none", marginTop: "var(--tasty-banner-more-reason-glyph-offset)" }}><Icon name="info" size={14} /></span>
              <span style={{ minWidth: 0 }}>Can't tell which program is running, so nothing can be saved.</span>
            </div>
            <MenuItem separator />
            <MenuItem disabled wrap aria-disabled="true" icon={bic.bell} label="Don't show again for this program" />
            <MenuItem disabled wrap aria-disabled="true" icon={<Icon name="mouse" />} label="Let Tasty handle clicks in this program" />
          </>)}
        </div>
      )}
    </span>
  );
}

// ── the affordance column's reveal rule, matched to the app (banner.rs) ──
// The × shows only while the pointer is on the card, whether or not the ⋯ menu is open. "On the card" is the card's own
// box: the app tests the pointer against the card rect alone, so the part of an open menu that hangs below the card
// does not count, and the part that lies over the card does. The ⋯ shows while the card is hovered or its menu is open
// (show_more), lit while open; the × slot keeps its width when the × hides, so the ⋯ never moves. A TTL countdown
// pauses on the same hover, not on an open menu. The app draws ⋯ only then, so a hidden ⋯ is not there to hold focus:
// while the column is hidden the trigger leaves the Tab order, and a focus inside the column (a press released off the
// card, a script's focus()) is let go, so no control holds focus unseen. Hosts spread cardProps on the
// [data-banner-card] element and columnProps on the affordance column, and pass dismissProps to BannerDismiss, so the
// × reads this rule in every host.
function useBannerAffordance({ more, menuOpen }) {
  const [hover, setHover] = React.useState(false);
  const column = React.useRef(null);
  const hidden = more && !(hover || menuOpen);
  React.useEffect(() => {
    const c = column.current;
    if (hidden && c && c.contains(document.activeElement)) document.activeElement.blur();
  }, [hidden]);
  // over and move also fire on the menu, a child of the card in the DOM, so the pointer is tested against the card box
  const track = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    setHover(e.clientX >= r.left && e.clientX < r.right && e.clientY >= r.top && e.clientY < r.bottom);
  };
  const cardProps = { onMouseOver: track, onMouseMove: track, onMouseLeave: () => setHover(false) };
  const columnProps = { ref: column, onFocus: more ? (e) => { if (hidden) e.target.blur(); } : undefined };
  const dismissProps = { bannerHover: hover };
  return { hover, hidden, cardProps, columnProps, dismissProps };
}

function Banner({ data, recessed, zIndex, backgrounded, onClose, onMenuKeys }) {
  const { glyph, glyphColor, title, body, actions, ttl, app } = data;
  const more = !!data.more; // 2026-11-03 — drawn whether or not the program name is known (unknown → disabled menu form)
  const [menuOpen, setMenuOpen] = React.useState(false);
  const { hidden, cardProps, columnProps, dismissProps } = useBannerAffordance({ more, menuOpen });
  // the host paints the surface under the open menu unfocused while the menu holds key focus
  const [menuKeys, setMenuKeys] = React.useState(false);
  useBeforePaint(() => { onMenuKeys && onMenuKeys(menuKeys); }, [menuKeys]);
  React.useEffect(() => () => { onMenuKeys && onMenuKeys(false); }, []);
  const onAction = (which) => { if (which === "notice") onClose && onClose(); };
  return (
    <BannerShell recessed={recessed} zIndex={zIndex}>
      <div data-banner-card="" {...cardProps}
        style={{ display: "flex", alignItems: "flex-start", gap: "var(--tasty-banner-gap)",
          padding: "var(--tasty-banner-padding-y) var(--tasty-banner-padding-x)" }}>
        <span style={{ display: "inline-flex", flex: "none", marginTop: "var(--tasty-size-1)",
          color: glyphColor || "var(--tasty-banner-icon-fg)" }}>{glyph}</span>
        <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "var(--tasty-size-2)",
          paddingRight: "var(--tasty-banner-more-reserve)" }}>
          <div style={{ fontSize: "var(--tasty-banner-title-font-size)", fontWeight: "var(--tasty-font-weight-semibold)",
            color: "var(--tasty-text-primary)", lineHeight: "var(--tasty-line-height-ui)" }}>{title}</div>
          {body && <div style={{ fontSize: "var(--tasty-banner-body-font-size)", color: "var(--tasty-banner-body-fg)",
            lineHeight: "var(--tasty-line-height-ui)" }}>{body}</div>}
          {actions && <div style={{ display: "flex", gap: "var(--tasty-space-sm)", marginTop: "var(--tasty-space-xs)" }}>{actions}</div>}
        </div>
        {/* affordance column — the ⋯ trigger (when the banner has one) then the dismiss slot */}
        <span {...columnProps}
          style={{ position: "absolute", top: "var(--tasty-banner-padding-y)", right: "var(--tasty-space-sm)",
          display: "flex", alignItems: "center", gap: "var(--tasty-banner-more-column-gap)",
          opacity: hidden ? 0 : 1,
          transition: "opacity var(--tasty-banner-fade) var(--tasty-ease-ui)" }}>
          {more && <BannerMore app={app} open={menuOpen} setOpen={setMenuOpen} onAction={onAction} onKeys={setMenuKeys} hidden={hidden} />}
          <BannerDismiss ttl={ttl} {...dismissProps} backgrounded={backgrounded} onClose={onClose} />
        </span>
      </div>
    </BannerShell>
  );
}

// ── sample banners ──────────────────────────────────────────────────────
// Built lazily (at render) — NOT at module load. These compose DS components
// (Kbd / Button), and inside the compiled bundle this file evaluates before
// the DS namespace finishes populating, so a module-level `const SAMPLES`
// would create elements from still-undefined components. makeSamples() runs
// from BannerHost's render, by which point the namespace is ready.
function makeSamples() {
  return {
  mouse: {
    id: "mouse-capture", glyph: bic.mouse, glyphColor: "var(--tasty-text-secondary)", more: true, app: "vim",
    title: "Mouse reporting captured your drag",
    body: (<><b style={{ color: "var(--tasty-text-secondary-raised)" }}>vim</b> has mouse tracking on, so drag-to-select is disabled. Hold <Kbd keys="Shift" /> to select anyway.</>),
  },
  mouseUnknown: {
    id: "mouse-capture", glyph: bic.mouse, glyphColor: "var(--tasty-text-secondary)", more: true, app: null,
    title: "Mouse reporting captured your drag",
    body: (<>The running program has mouse tracking on, so drag-to-select is disabled. Hold <Kbd keys="Shift" /> to select anyway.</>),
  },
  preset: {
    id: "preset-applied", glyph: bic.check, glyphColor: "var(--tasty-accent-success)", ttl: 6,
    title: (<>Preset <b style={{ color: "var(--tasty-text-primary)" }}>Dev split</b> applied to this tab.</>),
  },
  shell: {
    id: "shell-integration-missing", glyph: bic.warn, glyphColor: "var(--tasty-accent-warning)", ttl: 10,
    title: "Shell integration not detected",
    body: "Command-completion hooks (docker build, just run, etc.) need OSC 133 shell integration. See docs/features/hooks for setup.",
  },
  err: {
    id: "write-failed", glyph: bic.warn, glyphColor: "var(--tasty-accent-danger)",
    title: "Couldn’t write config.toml",
    body: "Permission denied. Check the file owner, or open it to resolve the conflict.",
    actions: (<><Button variant="secondary" size="sm">Retry</Button><Button variant="ghost" ground="raised" size="sm">Open file</Button></>),
  },
  };
}

// ── interactive host — one shown per scope, the rest queue (max 5) ──────
function BannerHost() {
  const SAMPLES = React.useMemo(makeSamples, []);
  const [stack, setStack] = React.useState(() => [SAMPLES.mouse]); // [0] = shown
  const [bg, setBg] = React.useState(false);                 // scope backgrounded → TTL pauses
  const [menuKeys, setMenuKeys] = React.useState(false);     // an open ⋯ menu holding key focus → the terminal paints unfocused
  const bed = menuKeys ? "unfocused" : "focused";

  const spawn = (key) => setStack((s) => {
    const sample = { ...SAMPLES[key] };
    if (s[0] && s[0].id === sample.id) return [{ ...sample, _k: Math.random() }, ...s.slice(1)]; // same id shown → reset
    if (s.some((b) => b.id === sample.id)) return s;          // dup already queued → ignore
    if (s.length >= 6) return s;                              // 1 shown + 5 queued = full → ignore
    return [...s, sample];
  });
  const close = () => setStack((s) => s.slice(1));

  const shown = stack[0];
  const queued = Math.max(0, stack.length - 1);
  const Ctrl = ({ children, onClick, on }) => (
    <Button variant={on ? "secondary" : "ghost"} size="sm" onClick={onClick}>{children}</Button>
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)", width: "100%", maxWidth: 760 }}>
      {/* demo control bar — not part of the component */}
      <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", flexWrap: "wrap",
        padding: "var(--tasty-space-sm)", border: "var(--tasty-border-width) solid var(--tasty-separator)",
        borderRadius: "var(--tasty-radius)", background: "var(--tasty-bg-sidebar)" }}>
        <span style={{ fontFamily: "var(--tasty-font-label)", fontSize: "var(--tasty-font-size-micro)", textTransform: "uppercase",
          letterSpacing: "var(--tasty-letter-spacing-caps)", color: "var(--tasty-text-muted)" }}>spawn</span>
        <Ctrl onClick={() => spawn("mouse")}>Mouse capture</Ctrl>
        <Ctrl onClick={() => spawn("mouseUnknown")}>Mouse capture (name unknown)</Ctrl>
        <Ctrl onClick={() => spawn("preset")}>Preset (TTL 6s)</Ctrl>
        <Ctrl onClick={() => spawn("shell")}>Shell integration (TTL 10s)</Ctrl>
        <Ctrl onClick={() => spawn("err")}>Write error</Ctrl>
        <span style={{ width: "var(--tasty-border-width)", alignSelf: "stretch", background: "var(--tasty-separator)", margin: "0 var(--tasty-space-xs)" }} />
        <Ctrl on={bg} onClick={() => setBg((b) => !b)}>{bg ? "Backgrounded ✓" : "Background scope"}</Ctrl>
        <span style={{ flex: 1 }} />
        {queued > 0 && <Tag variant="accent">+{queued} queued</Tag>}
      </div>

      {/* faux scope: tab bar (must stay clear) + terminal content + the banner zone */}
      <div style={{ position: "relative", width: "100%", height: 320, borderRadius: "var(--tasty-radius)", overflow: "hidden",
        display: "flex", flexDirection: "column",
        border: "var(--tasty-border-width) solid var(--tasty-border-default)", background: `var(--tasty-surface-terminal-${bed}-bg)`,
        opacity: bg ? 0.55 : 1, transition: "opacity var(--tasty-banner-fade) var(--tasty-ease-ui)" }}>
        <div style={{ display: "flex", alignItems: "stretch", height: 28, flex: "none",
          background: "var(--tasty-bg-sidebar)", borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
          {["server", "dev", "vim"].map((t, i) => (
            <div key={t} style={{ display: "flex", alignItems: "center", padding: "0 var(--tasty-space-md)", fontSize: "var(--tasty-font-size-body)",
              borderRight: "var(--tasty-border-width) solid var(--tasty-separator)",
              background: i === 2 ? "var(--tasty-bg-panel)" : "transparent",
              color: i === 2 ? "var(--tasty-text-primary)" : "var(--tasty-text-muted)",
              boxShadow: i === 2 ? "inset 0 -2px 0 var(--tasty-accent-primary)" : "none" }}>{t}</div>
          ))}
        </div>
        {/* the surface: the terminal area under the tab bar, filling the rest of the scope. It holds the banner zone,
            which stays positioned against the scope; a press on it closes an open ⋯ menu, a press on the tab bar does not. */}
        <div data-banner-surface="" style={{ flex: "1 1 auto", minHeight: 0 }}>
          <div data-terminal-content="" style={{ padding: "var(--tasty-space-md) var(--tasty-size-14)", fontFamily: "var(--tasty-font-mono)",
            fontSize: "var(--tasty-font-size-term-sm)", lineHeight: 1.6, color: `var(--tasty-surface-terminal-${bed}-fg)`, opacity: 0.4 }}>
            <div><span data-audit-exempt="ansi-content" style={{ color: "var(--tasty-ansi-green)" }}>~/tasty</span> $ vim src/main.rs</div>
            <div>-- VISUAL --   1,1   Top</div>
          </div>
          {/* banner zone — 8px below the tab bar, 8px side margins, no bottom margin */}
          <div style={{ position: "absolute", top: "calc(28px + var(--tasty-banner-margin))",
            left: "var(--tasty-banner-margin)", right: "var(--tasty-banner-margin)" }}>
            {shown && <Banner key={shown.id + (shown._k || "")} data={shown} backgrounded={bg} onClose={close} onMenuKeys={setMenuKeys} />}
            {!shown && (
              <div style={{ textAlign: "center", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)", paddingTop: "var(--tasty-space-md)" }}>
                No banner — spawn one above.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export { Banner, BannerShell, BannerDismiss, BannerHost, useBannerMoreMenu, useBannerAffordance };
