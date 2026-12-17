// About and Open source licenses: the pages the Tasty menu's About row opens. Both are pages in the page frame, with
// back in the title row: back on Open source licenses returns to About, and back on About returns to the workspace. The
// system back does the same as each back button. What the notice file holds is the product's; the text here is a
// sample.
import React from "react";
import { Cluster, Section, Spec, Stage, View, Views } from "../../gallery/parts/specimen.jsx";
import { ListRow } from "../parts/list-row.jsx";
import { PageFrame } from "../parts/page-frame.jsx";
import { st } from "../strings/settings.js";
import { SpecTable } from "./kit.jsx";
import { Screen, TALL } from "./popup-menu.jsx";
import { PORTRAIT } from "./tab-bar.jsx";
import { Phone, TABLET, TABLET_HEIGHT, column } from "./remote-kit.jsx";
import { LANGS } from "./remote-languages.jsx";
import { TastyMenuWithRemote } from "./remote-page.jsx";
import { words } from "./keybindings.jsx";

const EN = words();
const VERSION = "0.4.0";

// Sample notice text: a notice file is plain text, often laid out in columns and rules of its own.
const NOTICE = `Tasty for Android uses the open source software below.

------------------------------------------------------------
example-terminal-core 1.2.0
https://example.com/example-terminal-core
MIT License
------------------------------------------------------------

Copyright (c) 2026 Example Authors

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.

------------------------------------------------------------
example-ssh 0.9.1
https://example.com/example-ssh
Apache License 2.0
------------------------------------------------------------

Licensed under the Apache License, Version 2.0 (the "License"); you may not use this file except in compliance with the License.`;

// About. pressed: "back" or "licenses".
export function AboutPage({ version = VERSION, pressed, w = EN }) {
  return (
    <PageFrame title={w.t("about")} pressed={pressed}>
      <ListRow name="Tasty" detail={w.t("about_version", version)} />
      <ListRow name={w.t("open_source_licenses")} chevron rule pressed={pressed === "licenses"} />
    </PageFrame>
  );
}

// Open source licenses: the notice file as it is, in the mono face, wrapped to the page. pressed: "back".
export function LicensesPage({ pressed, text = NOTICE, w = EN }) {
  return (
    <PageFrame title={w.t("open_source_licenses")} pressed={pressed}>
      <div style={{ padding: "var(--tasty-space-md) var(--tasty-android-popup-padding-x)", fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-body)",
        lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-text-primary)", whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{text}</div>
    </PageFrame>
  );
}

function Frames({ lang }) {
  const w = words(lang);
  return (
    <>
      <div lang={lang}><Screen width={PORTRAIT} height={TALL} held="logo" title="Tasty"><TastyMenuWithRemote t={w.r} ts={w.t} pressed="about" /></Screen></div>
      <Phone lang={lang}><AboutPage w={w} /></Phone>
      <Phone lang={lang}><LicensesPage w={w} text={NOTICE.split("\n").slice(0, 8).join("\n")} /></Phone>
    </>
  );
}

export function AboutSection() {
  return (
    <Section id="about" title="About">
      <div>
        <Spec id="about-page" title="About">
          <Stage eager variant="column" style={column}>
            <Cluster label="The About row of the Tasty menu, pressed"><Screen width={PORTRAIT} height={TALL} held="logo" title="Tasty"><TastyMenuWithRemote pressed="about" /></Screen></Cluster>
            <Cluster label="About: the app and its version, then the licenses"><Phone><AboutPage /></Phone></Cluster>
            <Cluster label="Open source licenses pressed"><Phone><AboutPage pressed="licenses" /></Phone></Cluster>
          </Stage>
          <Views>
            <View name="about-back-pressed" label="Back pressed: returns to the workspace"><Phone><AboutPage pressed="back" /></Phone></View>
            <View name="about-tablet" label="Tablet" wide><Phone width={TABLET} height={TABLET_HEIGHT}><AboutPage /></Phone></View>
          </Views>
          <SpecTable head={["Part", "Shows", "Drawn with"]}
            rows={[
              ["Title row", `Back and ${st("about")}. No action buttons and no More`, "Page frame, unchanged"],
              ["App", `Tasty, and under it ${st("about_version", VERSION)}. Not a target: it opens nothing`, "List row with a detail line"],
              ["Licenses", `${st("open_source_licenses")} after a rule, with a chevron. A tap opens that page over About`, "List row with a chevron"],
              ["Back", "The back button and the system back close About and return to the workspace, whichever surface had focus", ""],
              ["New sizes", "None", ""],
            ]} />
        </Spec>

        <Spec id="about-licenses" title="Open source licenses">
          <Stage eager variant="column" style={column}>
            <Cluster label="The notice file, from its start (sample text)"><Phone><LicensesPage /></Phone></Cluster>
            <Cluster label="Back pressed: returns to About"><Phone><LicensesPage pressed="back" text={NOTICE.split("\n").slice(0, 8).join("\n")} /></Phone></Cluster>
          </Stage>
          <Views>
            <View name="about-licenses-tablet" label="Tablet" wide><Phone width={TABLET} height={TABLET_HEIGHT}><LicensesPage /></Phone></View>
          </Views>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["Title row", `Back and ${st("open_source_licenses")}. It stays while the text scrolls under it`],
              ["Text", "The notice file as it is, in the mono face at body size and primary ink, so its own columns and rules keep their shape. It wraps at the page's width: nothing scrolls sideways. Inset space-md at the top and bottom and the page inset at the sides"],
              ["Scrolling", "The page scrolls, with the scroll lane at the right while any of the text is out of view"],
              ["Selecting", "The text can be selected and copied with the system's long press"],
              ["Back", "The back button and the system back return to About"],
              ["New sizes", "None"],
            ]} />
        </Spec>

        <Spec id="about-languages" title="About words in each language">
          <Stage eager variant="column">
            {LANGS.map(([lang, label]) => (
              <Cluster key={lang} label={`${label}: menu row, About, Open source licenses`}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" }}><Frames lang={lang} /></div>
              </Cluster>
            ))}
          </Stage>
          <SpecTable head={["Spot", "Rule"]}
            rows={[
              ["Titles and rows", "One line, cut at the end"],
              ["App name", "Tasty in every language"],
              ["Notice text", "Not translated: the file is shown as it is"],
            ]} />
        </Spec>
      </div>
    </Section>
  );
}
