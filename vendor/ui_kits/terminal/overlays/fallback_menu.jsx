import React from "react";
import { MenuBody } from "./menu_body.jsx";

// Tasty UI kit — fallback context menu (2026-11-11).
// Tasty draws this menu in two cases. Every other context menu is the OS menu.
// 1. The native (OS) context menu cannot be opened. That is decided by whether the native menu can open, not by a list
//    of causes: today it is Linux with the display backend causes 1 (native Wayland, no XWayland), 1b (the X server in
//    DISPLAY unreachable) and 2 (a GDK_BACKEND value that does not allow x11), and any other GTK init failure
//    (gtk-init: an X11 window with GDK_BACKEND unset or allowing x11).
// 2. On every OS, the menu of a webview surface and of a plugin surface with menu items of its plugin: Copy on a
//    webview, then the plugin's items. No OS menu is tried first. A surface with none of these rows opens the usual menu.
// It is never offered as a choice and never shown next to an OS menu.
// It draws the same item model as the native menu, row for row: label, enabled, tooltip (the reason a row is off),
// shortcut, icon, separator, submenu. No check mark, no danger ink (the model has none), and nothing of its own:
// no title, no "fallback" marker, no extra row.
// The rows, the submenu, the pointer, the keys, the size and the scroll are the shared menu body's (menu_body.jsx),
// the one the Tools menu draws too: menu-* container tokens, the popup-content-margin ring, shadow-popover, no scrim,
// 28px MenuItem rows. This file holds what is this menu's own: its place at the click point, the edge margin, its width
// limits and labels that wrap.
//
// items: the item model of menu_body.jsx. click: the point it opens at, in the window's inner rect.
// live: the pointer and the keys work and the menu takes key focus; onRun(item) and onClose then answer. Without it the
// menu is a picture: active (the marked row's path), open (how many submenus are open along it), held (rows take no
// hover tint) and tip (the index of a disabled row whose reason is showing; the app shows it on pointer hover) freeze it.

// Position from the click point (top-left corner at the point). Each axis on its own:
// right of / below the point; if that side does not fit, left of / above it; then the result is always clamped
// to [margin, window - margin - size], so a click inside the margin (x or y below 8, even 0) still keeps the gap.
// Both sizes are capped first at window - 2 margins (the width also at fallback-menu-max-width; in a window narrower
// than min-width + 2 margins the cap wins over min-width), so the clamp range is never empty.
function placeFallbackMenu(click, size, win, margin) {
  const axis = (p, s, w) => {
    const c = p + s <= w - margin ? p : p - s >= margin ? p - s : p;
    return Math.max(margin, Math.min(c, w - margin - s));
  };
  const w = Math.min(size.w, win.w - 2 * margin);
  const h = Math.min(size.h, win.h - 2 * margin);
  return { left: axis(click.x, w, win.w), top: axis(click.y, h, win.h) };
}

function FallbackMenu({ items, click, live = false, active, open, held, tip = -1, onRun, onClose }) {
  const ref = React.useRef(null);
  // The window's inner rect is the menu's containing block: the box this menu is placed in.
  const win = () => { const host = ref.current.parentElement; return { w: host.clientWidth, h: host.clientHeight }; };
  const margin = () => parseFloat(getComputedStyle(ref.current).getPropertyValue("--tasty-fallback-menu-edge-margin")) || 0;
  const room = () => { const s = win(), m = margin(); return { top: m, left: m, right: s.w - m, bottom: s.h - m }; };
  return (
    <>
      <span ref={ref} hidden />
      <MenuBody items={items} room={room} place={(size) => placeFallbackMenu(click, size, win(), margin())}
        minWidth="--tasty-fallback-menu-min-width" maxWidth="--tasty-fallback-menu-max-width" wrap
        boxProps={{ "data-fallback-menu": "" }} live={live} active={active} open={open} held={held ?? live} tip={tip} onRun={onRun} onClose={onClose} />
    </>
  );
}

export { FallbackMenu, placeFallbackMenu };
