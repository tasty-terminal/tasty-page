// The Android gallery page. Tokens and specimen parts are read from the desktop canon and never copied or edited here.
// The prose is site copy, so Codex writes it in copy.js. See ../README.md.
import React from "react";
import { COPY } from "./copy.js";
import { LayoutSection } from "./layout.jsx";
import { PopupMenuSection } from "./popup-menu.jsx";
import { RenameSection } from "./rename.jsx";
import { RemoteConfigSection } from "./remote-config.jsx";
import { RemoteFilesSection } from "./remote-files.jsx";
import { RemoteGitSection } from "./remote-git.jsx";
import { RemoteDocsSection } from "./remote-docs.jsx";
import { RemoteHostSection } from "./remote-host.jsx";
import { RemotePairingSection } from "./pairing.jsx";
import { RemoteInspectSection } from "./remote-inspect.jsx";
import { RemoteKeysSection } from "./remote-keys.jsx";
import { RemoteLanguagesSection } from "./remote-languages.jsx";
import { RemotePageSection } from "./remote-page.jsx";
import { RemotePartsSection } from "./remote-parts.jsx";
import { RemoteSurfaceSection } from "./remote-surface.jsx";
import { PartsSection } from "./parts.jsx";
import { SettingsSection } from "./settings.jsx";
import { KeybindingsSection } from "./keybindings.jsx";
import { SettingsTransferSection } from "./settings-transfer.jsx";
import { SettingsHubSection } from "./settings-hub.jsx";
import { HubPassphraseSection } from "./hub-passphrase.jsx";
import { EasyControlsSection } from "./easy-controls.jsx";
import { EasyButtonsSection } from "./easy-buttons.jsx";
import { FloatingKeysSection } from "./floating-keys.jsx";
import { FloatingKeysSettingsSection } from "./floating-keys-settings.jsx";
import { BarsSection } from "./bars.jsx";
import { ScreenSizesSection } from "./screen-sizes.jsx";
import { AboutSection } from "./about.jsx";
import { TabBarSection } from "./tab-bar.jsx";
import { TerminalNoticeSection } from "./terminal-notice.jsx";
import { TokensSection } from "./tokens.jsx";
import { TouchSection } from "./touch.jsx";
import { WidthsSection } from "./widths.jsx";

const NAV = [
  { id: "tokens", label: "Tokens" },
  { id: "layout", label: "Layout rules" },
  { id: "touch", label: "Touch" },
  { id: "widths", label: "Phone and tablet widths" },
  { id: "tab-bar", label: "Pane tab bar" },
  { id: "popup-menu", label: "Popup menus" },
  { id: "rename-tab", label: "Rename tab" },
  { id: "terminal-notice", label: "Terminal notice" },
  { id: "parts", label: "Shared parts" },
  { id: "remote-parts", label: "Remote parts" },
  { id: "remote-page", label: "Remote page" },
  { id: "remote-host", label: "Host page" },
  { id: "remote-pairing", label: "Pair with a computer" },
  { id: "remote-config", label: "SSH config and Add host" },
  { id: "remote-keys", label: "Keys" },
  { id: "remote-inspect", label: "Settings check" },
  { id: "remote-surface", label: "Remote surfaces" },
  { id: "remote-files", label: "Explorer and image viewer" },
  { id: "remote-git", label: "Git" },
  { id: "remote-docs", label: "Document viewer" },
  { id: "remote-languages", label: "Remote words in each language" },
  { id: "settings", label: "Settings" },
  { id: "keybindings", label: "Keybindings" },
  { id: "settings-transfer", label: "Settings import and export" },
  { id: "settings-hub", label: "Tasty Hub" },
  { id: "hub-passphrase", label: "Hub passphrase and recovery key" },
  { id: "easy-controls", label: "Easy controls" },
  { id: "easy-buttons", label: "Easy controls buttons" },
  { id: "floating-keys", label: "Floating keys" },
  { id: "floating-keys-settings", label: "Floating keys settings" },
  { id: "bars", label: "Bars" },
  { id: "screen-sizes", label: "Layout and screen sizes" },
  { id: "about", label: "About" },
];

function AndroidGallery() {
  return (
    <>
      <TokensSection />
      <LayoutSection />
      <TouchSection />
      <WidthsSection />
      <TabBarSection />
      <PopupMenuSection />
      <RenameSection />
      <TerminalNoticeSection />
      <PartsSection />
      <RemotePartsSection />
      <RemotePageSection />
      <RemoteHostSection />
      <RemotePairingSection />
      <RemoteConfigSection />
      <RemoteKeysSection />
      <RemoteInspectSection />
      <RemoteSurfaceSection />
      <RemoteFilesSection />
      <RemoteGitSection />
      <RemoteDocsSection />
      <RemoteLanguagesSection />
      <SettingsSection />
      <KeybindingsSection />
      <SettingsTransferSection />
      <SettingsHubSection />
      <HubPassphraseSection />
      <EasyControlsSection />
      <EasyButtonsSection />
      <FloatingKeysSection />
      <FloatingKeysSettingsSection />
      <BarsSection />
      <ScreenSizesSection />
      <AboutSection />
    </>
  );
}

export const page = {
  nav: NAV,
  menuGroup: "Android",
  head: {
    title: "Android design",
    intro: COPY.intro || "A gallery for Tasty's Android design system: how tokens apply, layout rules, and shared components.",
    description: COPY.description || "A gallery for Tasty's Android design system, covering token usage, layout rules, and shared components.",
  },
  content: <AndroidGallery />,
};

export default function AndroidGalleryRoute() {
  return page.content;
}
