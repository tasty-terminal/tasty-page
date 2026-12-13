import React from "react";
import { Icon as TastyDesignSystem_41fd3f_Icon } from "../../../components/core/Icon.jsx";
import { MenuItem } from "../../../components/navigation/MenuItem.jsx";
import { RemoteRowMenuItems, isSavedRemoteRow } from "./remote_row.jsx";
import { isCloseEscape } from "./shared.jsx";

// Tasty UI kit — sidebar workspace-category context menu.
// Used by chrome.jsx Sidebar (right-click → SidebarContextMenu). Mirrors the tools_menu anchored-popup
// visual language (surface-raised · border-strong · radius · shadow-popover · 28px rows).
// Only shown when the "Workspace categories (folders)" setting is on.
//
// New i18n strings surfaced by this design (add to lang/{en,ko,ja}.toml):
//   workspace_category.add_workspace  — "워크스페이스 추가"
//   workspace_category.collapse       — "접기"
//   workspace_category.expand         — "펼치기"
// Existing keys reused: new_category / rename_category / delete_category / move_to_category.

// Resolved at render (see chrome.jsx DSIcon): the module-level `cx` map must not capture an undefined Icon.
const Icon = (p) => React.createElement(TastyDesignSystem_41fd3f_Icon, p);

// glyphs by name from the canonical set (icons/*.svg via <Icon name>)
const cx = {
  plus: <Icon name="plus" />,
  edit: <Icon name="edit" />,
  trash: <Icon name="trash" />,
  folder: <Icon name="folder" />,
  move: <Icon name="move" />,
  chevR: <Icon name="chevronRight" size={14} />,
};

// every anchored menu popup: menu-* container tokens + popup-content-margin (4) on all sides (2026-10-07)
const panelStyle = {
  background: "var(--tasty-menu-bg)", border: "var(--tasty-border-width) solid var(--tasty-menu-border)",
  borderRadius: "var(--tasty-menu-radius)", padding: "var(--tasty-popup-content-margin)", boxShadow: "var(--tasty-shadow-popover)",
  minWidth: 176,
};

function useDismiss(onClose) {
  React.useEffect(() => {
    const h = (e) => { if (isCloseEscape(e)) onClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);
}

// ── Right-click context menu — items resolve to the target under the cursor ──
// target: { kind: "background" | "category" | "workspace", cat?, ws? }
// A `normal`-reserved category shows only additive actions (no rename/delete).
function SidebarContextMenu({ x, y, target, onClose, categories = [] }) {
  useDismiss(onClose);
  const t = target || { kind: "background" };
  const reserved = t.kind === "category" && t.cat && t.cat.reserved;
  const saved = t.kind === "workspace" && isSavedRemoteRow(t.ws);
  // clamp within viewport — by the menu's measured size, so a long menu (a saved remote row's) opened near
  // the bottom or right edge keeps its last item on screen; before the first measure, a generous guess
  const panelRef = React.useRef(null);
  const [size, setSize] = React.useState({ w: 200, h: saved ? 420 : 200 });
  React.useLayoutEffect(() => {
    const el = panelRef.current;
    if (el) { const r = el.getBoundingClientRect(); if (r.width !== size.w || r.height !== size.h) setSize({ w: r.width, h: r.height }); }
  });
  const left = Math.max(8, Math.min(x, window.innerWidth - size.w - 8)), top = Math.max(8, Math.min(y, window.innerHeight - size.h - 8));
  const act = () => onClose();
  const moveTargets = (categories || []).filter((c) => !t.ws || c.id !== (t.cat && t.cat.id));
  return (
    <div onClick={onClose} onContextMenu={(e) => { e.preventDefault(); onClose(); }}
      style={{ position: "fixed", inset: 0, zIndex: 60 }}>
      <div ref={panelRef} onClick={(e) => e.stopPropagation()} role="menu" aria-label="Workspace categories"
        style={{ position: "fixed", left, top, ...panelStyle }}>
        {/* 2026-10-07 — flat list, no submenu: the product draws this with the OS-native menu.
            Inert "Move to category" header, then every OTHER category as a plain item. */}
        {/* a saved remote row: its whole menu, in the app's order (remote_row.jsx RemoteRowMenuItems) */}
        {saved && (
          <RemoteRowMenuItems state={t.ws.remoteState || "connected"} closed={!!t.ws.remoteClosed} shape={t.ws.remoteShape} onAct={act}
            categories={categories && categories.length ? moveTargets.filter((c) => !(t.cat && c.id === t.cat.id)).map((c) => (c.reserved ? "Workspaces" : c.name)) : null} />
        )}
        {t.kind === "workspace" && !saved && (
          <>
            <MenuItem label="Move to category" icon={cx.move} disabled />
            {moveTargets.filter((c) => !(t.cat && c.id === t.cat.id)).map((c) => (
              <MenuItem key={c.id} label={c.reserved ? "Workspaces" : c.name} onClick={act} />
            ))}
          </>
        )}
        {t.kind === "category" && (
          <>
            {/* Additive action first — create a workspace INTO this category. Shown for reserved
                `normal` too: additive-only means rename/delete are barred, not add. */}
            <MenuItem label="Add workspace" icon={cx.plus} onClick={act} />
            <MenuItem separator />
            {!reserved && (
              <>
                <MenuItem label="Rename category" icon={cx.edit} onClick={act} />
                <MenuItem label="Delete category" icon={cx.trash} danger onClick={act} />
                <MenuItem separator />
              </>
            )}
          </>
        )}
        {t.kind === "workspace" && !saved && <MenuItem separator />}
        {!saved && <MenuItem label="New category" icon={cx.plus} onClick={act} />}
        {/* local workspace menus: Force detach with its separator, enabled only while this Tasty serves the workspace
            to another client (ws.attached), otherwise disabled with no reason (2026-11-23). Not on a mirror (a saved
            remote row or an agent mirror): no other client can hold a mirror, so the item is left out with its
            separator, not disabled */}
        {t.kind === "workspace" && !saved && !t.ws.mirror && (
          <>
            <MenuItem separator />
            <MenuItem label="Force detach" disabled={!t.ws.attached} onClick={t.ws.attached ? act : undefined} />
          </>
        )}
      </div>
    </div>
  );
}

export { SidebarContextMenu };
