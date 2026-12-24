import React from "react";
import { WorkspaceRow } from "../../ui_kits/terminal/chrome.jsx";

// Stand-in pictures for the four scenes of the single-computer branch. The app ships captures of the real window: 640 × 360,
// saved at 2x (1280 × 720), one in Mocha and one in Latte, with English UI and these made-up names. A stand-in is drawn in
// the page's theme, so it shows the pair without two files.

const W = 640, H = 360;
const dim = { color: "var(--tasty-text-muted)" };
const Line = ({ children, style }) => <div style={{ whiteSpace: "pre", ...style }}>{children}</div>;
const Prompt = ({ children }) => <Line><span style={dim}>mina@laptop ~ % </span>{children}</Line>;
const Ansi = ({ c, children }) => <span data-audit-exempt="ansi-content" style={{ color: `var(--tasty-ansi-${c})` }}>{children}</span>;

const SCENES = {
  center: {
    active: "agents", tabs: ["agent", "logs"],
    lines: <>
      <Prompt>claude</Prompt>
      <Line> </Line>
      <Line><Ansi c="magenta">●</Ansi> Ready. This computer is the master</Line>
      <Line>  of your network.</Line>
      <Line> </Line>
      <Line><span style={dim}>&gt; </span>Build the release on whichever</Line>
      <Line>  computer has the build tools.</Line>
    </>,
  },
  join: {
    active: "agents", tabs: ["zsh"],
    lines: <>
      <Prompt>tasty tool network configure</Prompt>
      <Line>laptop   master</Line>
      <Line>desk     leaf     <Ansi c="green">connected</Ansi></Line>
      <Line>studio   leaf     <Ansi c="green">connected</Ansi></Line>
      <Line> </Line>
      <Prompt> </Prompt>
    </>,
  },
  hand: {
    active: "agents", tabs: ["agent", "logs"],
    lines: <>
      <Line><span style={dim}>&gt; </span>Run the tests on another computer.</Line>
      <Line> </Line>
      <Line><Ansi c="magenta">●</Ansi> I'll submit it as a task.</Line>
      <Line> </Line>
      <Line><Ansi c="green">●</Ansi> tasty agent task-create --name test \</Line>
      <Line>    --label build --command …</Line>
      <Line style={dim}>  run 7c1e submitted</Line>
    </>,
  },
  result: {
    active: "agents", tabs: ["agent", "logs"],
    lines: <>
      <Prompt>tasty agent task-get 7c1e</Prompt>
      <Line>id: 7c1e</Line>
      <Line>name: test</Line>
      <Line>state: succeeded</Line>
      <Line>command: run: cargo test</Line>
      <Line>machine: desk (device 4f20)</Line>
      <Line>exit_code: 0</Line>
    </>,
  },
};

function SceneWindow({ scene }) {
  const s = SCENES[scene];
  return (
    <div aria-hidden="true" style={{ width: W, height: H, display: "flex", background: "var(--tasty-bg-panel)" }}>
      <div style={{ width: "var(--tasty-size-176)", flex: "none", background: "var(--tasty-bg-sidebar)", borderRight: "var(--tasty-border-width) solid var(--tasty-separator)", paddingTop: "var(--tasty-space-sm)" }}>
        {["agents", "web", "docs"].map((name) => <WorkspaceRow key={name} ws={{ name, status: name === "agents" ? "agent" : "idle" }} active={name === s.active} />)}
      </div>
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
        <div style={{ height: "var(--tasty-control-height-tab)", flex: "none", display: "flex", background: "var(--tasty-bg-sidebar)", borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)", fontSize: "var(--tasty-font-size-body)" }}>
          {s.tabs.map((t, i) => (
            <div key={t} style={{ display: "flex", alignItems: "center", padding: "0 var(--tasty-space-md)", borderRight: "var(--tasty-border-width) solid var(--tasty-separator)", ...(i ? { color: "var(--tasty-text-muted)" } : { background: "var(--tasty-bg-panel)", color: "var(--tasty-text-primary)" }) }}>{t}</div>
          ))}
        </div>
        <div data-terminal-content="" style={{ flex: 1, minHeight: 0, padding: "var(--tasty-space-md)", background: "var(--tasty-surface-terminal-focused-bg)", color: "var(--tasty-text-primary)", fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-body)", lineHeight: "var(--tasty-line-height-ui)" }}>{s.lines}</div>
      </div>
    </div>
  );
}

// The picture box: 16:9, as wide as the card allows, never drawn narrower than tutorial-picture-min-width. In a card
// narrower than that the box stays at the card's width and cuts the picture's right side.
export function ScenePicture({ scene, alt }) {
  const ref = React.useRef(null);
  const [box, setBox] = React.useState({ width: 644, min: 440 });
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const read = () => setBox({ width: el.clientWidth, min: parseFloat(getComputedStyle(el).getPropertyValue("--tasty-tutorial-picture-min-width")) || 440 });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const drawn = Math.max(box.width, box.min);
  return (
    <div ref={ref} role="img" aria-label={alt} data-tutorial-shot={scene} lang="en"
      style={{ width: "100%", boxSizing: "border-box", height: drawn * (H / W), flex: "none", overflow: "hidden", pointerEvents: "none", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)" }}>
      <div style={{ width: W, height: H, transform: `scale(${drawn / W})`, transformOrigin: "0 0" }}><SceneWindow scene={scene} /></div>
    </div>
  );
}
