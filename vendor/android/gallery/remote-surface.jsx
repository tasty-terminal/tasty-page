// Explorer and the viewers as surfaces: what the three have in common in a tab, beside a terminal and beside each other.
// Which kinds are surfaces and what Back does are the product's (decided 2026-12-15); this section draws the head, the
// focus and the narrow widths. Their own content and states are in the Explorer, image viewer and document viewer
// sections. The part is SurfaceFrame in ../parts/page-frame.jsx.
import React from "react";
import { Cluster, Section, Spec, Stage, View, Views } from "../../gallery/parts/specimen.jsx";
import { FrameButton, Replace } from "../parts/feedback.jsx";
import { SURFACE_FRAME_TOKENS } from "../parts/page-frame.jsx";
import { ProgressBlock } from "../parts/progress.jsx";
import { Bar } from "../parts/tab-bar.jsx";
import { COPY } from "./copy.js";
import { Prose, SpecTable, TokenValue } from "./kit.jsx";
import { PHONE, PHONE_HEIGHT, Phone, ScreenWidth, TABLET, TABLET_HEIGHT, column, s } from "./remote-kit.jsx";
import { DocPage, DocStand, FILE_LINK, ReconnectBand, linkLostBand } from "./remote-docs.jsx";
import { ENTRIES, ExplorerPage, ImagePage, Picture } from "./remote-files.jsx";
import { Terminal } from "./tab-bar.jsx";

const v = (name) => `var(--tasty-${name})`;
// The narrowest phone the app is checked at; half of it is the narrowest surface in an even split.
const SMALL = 320;

// One tab split in two. dir: "row" side by side, "column" stacked. focus: 0 or 1, the surface with focus. The bar is the
// pane's, so it is drawn once, and the tab takes the focused surface's name. As every frame here, it grows past the real
// screen to show the whole content; in the app each surface scrolls its own content in its share.
function Split({ width = PHONE, height = PHONE_HEIGHT, dir = "column", focus = 0, tab, children }) {
  const line = `${v("border-width")} solid ${v("border-frame")}`;
  return (
    <div style={{ width: `${width}px`, flex: "none", display: "flex", flexDirection: "column", outline: `${v("border-width")} solid ${v("border-frame")}` }}>
      <Bar pane={width} tabs={["Terminal 1", tab]} selected={1} logo />
      <ScreenWidth.Provider value={null}>
        <div style={{ display: "flex", flexDirection: dir, minHeight: `${height}px`, alignItems: "stretch" }}>
          {children.map((child, i) => (
            <div key={i} style={{ flex: "1 1 0", minWidth: 0, display: "flex", flexDirection: "column", boxSizing: "border-box", ...(i ? { [dir === "row" ? "borderLeft" : "borderTop"]: line } : null) }}>
              {child(focus === i)}
            </div>
          ))}
        </div>
      </ScreenWidth.Provider>
    </div>
  );
}

const FEW = ENTRIES.slice(0, 4);
const terminal = (focused) => <Terminal focused={focused} lines={6} style={{ flex: 1 }} />;
const explorer = (focused) => <ExplorerPage focused={focused} entries={FEW} />;
const doc = (focused) => <DocPage focused={focused} />;
const html = (focused) => <DocPage focused={focused} name="site.html"><DocStand label="The page as its own styles draw it" style={{ flex: 1 }} /></DocPage>;
const image = (focused) => <ImagePage focused={focused} />;
// An image smaller than its area, so the bed around it shows.
const small = (focused) => <ImagePage focused={focused} name="favicon.ico" info={[64, 64, "1.4 KiB"]} picture={<Picture style={{ width: `calc(4 * ${v("space-lg")})`, aspectRatio: "1 / 1" }} />} />;
const docLost = (focused) => <DocPage focused={focused} bands={linkLostBand(FILE_LINK)} />;
const docQueued = (focused) => <DocPage focused={focused} bands={<ReconnectBand state="queued" />} />;
const receiving = (focused) => <DocPage focused={focused} name="trace.md"><ProgressBlock title={s("recv_title")} body={s("recv_amount_unknown", "2.6 MiB")} actions={<FrameButton block label={s("btn_cancel")} />} /></DocPage>;
const lost = (focused) => <ExplorerPage focused={focused} off><Replace tone="error" title={s("file_lost")} actions={<FrameButton block primary label={s("btn_reconnect")} />} /></ExplorerPage>;

// The two surfaces of a split, each with focus in turn.
const both = (props, kids) => [0, 1].map((focus) => <Split key={focus} focus={focus} {...props} tab={props.names[focus]}>{kids}</Split>);
const Pair = ({ children }) => <div style={{ display: "flex", gap: v("space-lg"), alignItems: "flex-start" }}>{children}</div>;

export function RemoteSurfaceSection() {
  return (
    <Section id="remote-surface" title="Remote surfaces">
      <div>
        <Spec id="remote-surface-head" title="A whole tab" when={COPY.remoteSurfaceWhen}>
          <Stage eager variant="column" style={column}>
            <Cluster label="Explorer: the tab has the folder's name, the head where it is"><Phone><ExplorerPage /></Phone></Cluster>
            <Cluster label="Document viewer: the same head, no action"><Phone><DocPage /></Phone></Cluster>
            <Cluster label="Image viewer: the same head, one action"><Phone><ImagePage /></Phone></Cluster>
          </Stage>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["Tab", "What the surface shows: the folder's or the file's name, or the name the user gave the tab. Cut at its end, as every tab"],
              ["Head", "Where it is, the same two lines on the three kinds: the host's alias in semibold, and under it the whole path in mono, cut at its start. The name is not a line of its own: the tab has it, and it is the path's end, which is never cut. So a split surface without focus, or one in a tab the user named, still says which file it is"],
              ["Height", "One row unit, 48, at every width and on every kind, with an action or without, so the content does not move between tabs. Not lower: the + and logo targets of the tab bar reach 8 into it, and its own buttons need what is left"],
              ["Ground", "bg-sidebar over a separator rule, the ground of every surface head. A page's and a popup's title row are bg-panel"],
              ["No back button", "The system back opens the Tasty menu, over every surface. A button that does that is the logo"],
              ["Closing", "As a terminal: Close surface or Close tab. The head has no close button"],
              ["Loading", "The bar runs on the head's bottom edge, as on a page's title row"],
            ]} />
          <SpecTable head={["Token", "Reads", "Value", "Sets"]} mono={[0, 1, 2]} rows={SURFACE_FRAME_TOKENS.map(([name, from, use]) => [name, from, <TokenValue name={name} />, use])} />
          <Prose k="remoteSurfaceNote" />
        </Spec>

        <Spec id="remote-surface-focus" title="Focus in a split" when={COPY.remoteSurfaceFocusWhen}>
          <Stage eager variant="column" style={column}>
            <Cluster label="Stacked: Explorer and a terminal, each with focus in turn"><Pair>{both({ names: ["tasty", "~/work/tasty"] }, [explorer, terminal])}</Pair></Cluster>
            <Cluster label="Stacked: a Markdown document and an image"><Pair>{both({ names: ["README.md", "favicon.ico"] }, [doc, small])}</Pair></Cluster>
          </Stage>
          <Stage eager variant="column" style={column}>
            <Cluster label="Stacked: an HTML document and Explorer. The document paints its own ground, so the edge over its head shows focus"><Pair>{both({ names: ["site.html", "tasty"] }, [html, explorer])}</Pair></Cluster>
            <Cluster label="Tablet, side by side: Explorer with focus, a document without"><Split width={TABLET} height={TABLET_HEIGHT} dir="row" focus={0} tab="tasty">{[(f) => <ExplorerPage focused={f} />, doc]}</Split></Cluster>
          </Stage>
          <SpecTable head={["Kind", "With focus", "Without focus", "Stays the same"]} mono={[1, 2]}
            rows={[
              ["Explorer", "surface-bed-focused", "surface-bed-unfocused", "Head, bands, rows and their inks"],
              ["Markdown document", "md-doc-bg, md-table-row-bg, md-table-row-bg-zebra", "surface-markdown-unfocused-bg, md-table-row-bg-unfocused, md-table-row-bg-zebra-unfocused", "Head, bands, code fill, inks"],
              ["Image", "surface-bed-focused around the image", "surface-bed-unfocused", "Head, bands, the image and its checker, the info row"],
              ["HTML and SVG document", "surface-focus-edge-focused", "surface-focus-edge-unfocused", "Everything else. The edge keeps its 2 over the head in both states, so nothing moves"],
              ["Terminal", "surface-terminal-focused-bg", "surface-terminal-unfocused-bg", "As on the Pane tab bar section"],
            ]} />
          <SpecTable head={["Rule", "Value"]}
            rows={[
              ["One mark", "The bed, or the edge, is the only mark of focus on a surface, the same as a terminal's beside it. No border around the surface in the accent: the accent edge on the tab already marks the pane, and a frame would take a line from every side"],
              ["States", "Receiving, a Replace and an empty folder stand on the same bed and follow focus too. In an HTML or SVG viewer they stand on bg-panel and the edge shows focus"],
              ["When it is shown", "Always, also with one surface in the tab: alone it has focus unless a popup, a page or another pane has it"],
              ["Change", "In one frame, with no motion. Nothing is laid out, reloaded or scrolled again"],
              ["Between surfaces", "One border-width line in border-frame"],
            ]} />
        </Spec>

        <Spec id="remote-surface-narrow" title="Narrow splits" when={COPY.remoteSurfaceNarrowWhen}>
          <Stage eager variant="column" style={column}>
            <Cluster label={`Side by side on ${PHONE} dp: Explorer and a document`}><Split dir="row" focus={0} tab="tasty">{[explorer, doc]}</Split></Cluster>
            <Cluster label={`Side by side on ${PHONE} dp: an image and a terminal`}><Split dir="row" focus={0} tab="screenshot-2026-11-30-terminal-split.png">{[image, terminal]}</Split></Cluster>
            <Cluster label={`Side by side on ${SMALL} dp: Explorer and an HTML document`}><Split width={SMALL} dir="row" focus={1} tab="site.html">{[explorer, html]}</Split></Cluster>
          </Stage>
          <Views>
            <View name="surface-narrow-states" label="Receiving, and a lost connection, in half of a phone"><Split dir="row" focus={1} tab="tasty">{[receiving, lost]}</Split></View>
            <View name="surface-narrow-band" label="The band of a link whose connection is gone, in half of a phone"><Split dir="row" focus={0} tab="README.md">{[docLost, terminal]}</Split></View>
            <View name="surface-narrow-reconnect" label="Reconnecting in line, in half of a phone: the two cancels take a line each"><Split dir="row" focus={0} tab="README.md">{[docQueued, terminal]}</Split></View>
          </Views>
          <SpecTable head={["Spot", "Rule"]}
            rows={[
              ["Head", "The same head. Its buttons keep their 48 and their place and the two lines give way, so Up is never behind another tap: it is the only way to a parent folder. At half of 320 the alias and the path keep 48, about the last seven characters of the path"],
              ["Rows", "The list row's rules, unchanged: one row unit, the name cut at its end, then the detail line"],
              ["Document", "The text takes the surface's width less the two insets. A wide table or code block scrolls in its own box, as at any width"],
              ["Image", "Fitted to the area that is left. In the info row the zoom keeps its whole width and the dimensions give way"],
              ["Bands, Replace, receiving", "Words wrap. They scroll with the content, except bands over a document: those stand above it and take at most half of the height under the head, then scroll there. Buttons keep their whole word"],
              ["No smaller form", "Nothing is hidden or moved by width. A surface that is too narrow is the user's split, and the user moves the line"],
            ]} />
        </Spec>
      </div>
    </Section>
  );
}
