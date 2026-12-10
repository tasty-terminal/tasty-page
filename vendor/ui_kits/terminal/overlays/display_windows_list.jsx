import React from "react";
import { Button } from "../../../components/core/Button.jsx";
import { Icon } from "../../../components/core/Icon.jsx";
import { IconButton } from "../../../components/core/IconButton.jsx";
import { Tag } from "../../../components/core/Tag.jsx";
import { CenterState } from "../../../components/feedback/CenterState.jsx";
import { Tooltip } from "../../../components/feedback/Tooltip.jsx";
import { InfoModalShell } from "./info_modal.jsx";
import { dwCopy } from "../display_window_copy.js";

// Tasty UI kit — the Display windows popup: the display window layouts the app keeps, to open again or delete.
// A display window shows one workspace that belongs to no window. Closing the window ends its surfaces and keeps the
// workspace's layout; this list holds those layouts and the ones whose window is open now. Opened from the Tools menu
// row display_window.list_menu_item and the command palette command of the same name, in any window.
// Shell: the info modal shell (440 wide, 140..360 tall, shared popup title bar, body scrolls, button row), centred over
// the window that opened it, with its scrim.
// Rows, in the order the layouts were made: name (body, text-primary) over its subtitle (caption mono, text-muted), then
// at the right end either
//   closed: Open (secondary sm) and a trash IconButton sm (display_window.list_delete), or
//   open:   the state Tag display_window.list_state_open, Show (secondary sm), and the trash button disabled with the
//           reason display_window.list_delete_disabled as its tooltip (the layout is in use while its window is open).
// Open makes a new display window for the layout, its surfaces started as the layout restore of a main window starts
// them; Show brings the open window to the front (one layout, one window). The trash asks first (DeleteLayoutDialog),
// because a deleted layout cannot come back.
// Empty: CenterState, glyph layers, display_window.list_empty_title over list_empty_body.
// Button row: New display window (secondary), so the popup also opens a new one.
// layouts: [{ name, sub, open }] · tip: the index of a row whose disabled trash shows its reason (gallery frames).

const rowS = { display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)",
  padding: "var(--tasty-space-sm) 0", borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)" };

function LayoutRow({ name, sub, open, lang, tip }) {
  const trash = (
    <IconButton size="sm" disabled={open} aria-label={dwCopy(open ? "display_window.list_delete_disabled" : "display_window.list_delete", lang)}
      title={open ? undefined : dwCopy("display_window.list_delete", lang)}><Icon name="trash" /></IconButton>
  );
  return (
    <div style={rowS} data-display-layout={open ? "open" : "closed"}>
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
        <span style={{ fontSize: "var(--tasty-font-size-body)", color: "var(--tasty-text-primary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name}</span>
        <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{sub}</span>
      </div>
      {open && <Tag>{dwCopy("display_window.list_state_open", lang)}</Tag>}
      <Button variant="secondary" size="sm">{dwCopy(open ? "display_window.list_show" : "display_window.list_open", lang)}</Button>
      {open
        ? <Tooltip open={tip} placement="bottom" content={dwCopy("display_window.list_delete_disabled", lang)}><span style={{ display: "inline-flex" }}>{trash}</span></Tooltip>
        : trash}
    </div>
  );
}

// onClose: the title bar's close button closes the popup (the host's close, as Escape and the scrim click).
function DisplayWindowsList({ layouts = [], lang = "en", tip = -1, onClose }) {
  return (
    <InfoModalShell id="display-windows" title={dwCopy("display_window.list_title", lang)} onClose={onClose}
      actions={<Button variant="secondary">{dwCopy("display_window.new", lang)}</Button>}>
      {layouts.length === 0
        ? <div style={{ minHeight: "var(--tasty-size-140)", display: "flex" }}>
            <CenterState glyph="layers" title={dwCopy("display_window.list_empty_title", lang)} sub={dwCopy("display_window.list_empty_body", lang)} />
          </div>
        : <div style={{ display: "flex", flexDirection: "column" }}>
            {layouts.map((l, i) => <LayoutRow key={l.name} {...l} lang={lang} tip={i === tip} />)}
          </div>}
    </InfoModalShell>
  );
}

// The confirm before a kept layout is deleted. Cancel is the default; Delete is the danger button.
function DeleteLayoutDialog({ name, lang = "en", cancel = "Cancel" }) {
  return (
    <InfoModalShell id="display-window-delete" title={dwCopy("display_window.delete_title", lang)}
      actions={<><Button variant="secondary">{cancel}</Button><Button variant="danger">{dwCopy("display_window.delete_confirm", lang)}</Button></>}>
      <p>{dwCopy("display_window.delete_body", lang, name)}</p>
    </InfoModalShell>
  );
}

export { DisplayWindowsList, DeleteLayoutDialog };
