// Load the kit's actual JSX in memory so the fixtures and instructions can be checked without a browser.
import assert from "node:assert/strict";
import { test } from "node:test";
import { build } from "esbuild";
import { HUB_SKILLS_COPY, HUB_SKILLS_LANGS, hk } from "../vendor/ui_kits/terminal/overlays/hub_skills_copy.js";

const { outputFiles } = await build({
  entryPoints: ["vendor/ui_kits/terminal/overlays/hub_skills.jsx"],
  bundle: true, platform: "node", format: "esm", write: false,
});
const { HUB_SKILLS, skillInstruction } = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].contents).toString("base64"));

test("each skill string has all four translations and only the instruction has placeholders", () => {
  assert.deepEqual(HUB_SKILLS_LANGS, ["en", "ko", "ja", "zh-Hans"]);
  for (const [key, row] of Object.entries(HUB_SKILLS_COPY)) {
    assert.match(key, /^hub\.skills\./);
    assert.deepEqual(Object.keys(row).sort(), [...HUB_SKILLS_LANGS].sort(), key);
    for (const [lang, text] of Object.entries(row)) {
      assert.ok(text.trim(), key + " " + lang);
      assert.equal(text.split("{}").length - 1, key === "hub.skills.instruction" ? 4 : 0, key + " " + lang);
    }
  }
});

test("the sample uses distinct example links and has a source-only item", () => {
  assert.ok(HUB_SKILLS.some((s) => !s.languageCode && !s.latest.file && s.latest.skillUrl));
  for (const { latest: { skillUrl, file } } of HUB_SKILLS) {
    assert.equal(new URL(skillUrl).origin, "https://hub.example");
    if (file) {
      assert.equal(new URL(file.downloadUrl).origin, "https://hub.example");
      assert.match(file.downloadUrl, /\.md$/);
      assert.notEqual(file.downloadUrl, skillUrl);
    }
  }
});

test("the instruction uses only the four list values, even when the skill has a body", () => {
  for (const lang of HUB_SKILLS_LANGS) {
    const sample = HUB_SKILLS.find((s) => s.languageCode === lang);
    const { name, languageCode, latest: { version, file } } = sample;
    const skill = { ...sample, summary: "NEVER SEND", get body() { assert.fail("read the skill body"); } };
    const text = skillInstruction(skill, lang);
    assert.equal(text, hk("instruction", lang, [name, languageCode, version, file.downloadUrl]));
    for (const field of [name, languageCode, version, file.downloadUrl]) assert.ok(text.includes(field), field);
    assert.ok(!text.includes("NEVER SEND") && !text.includes(sample.latest.skillUrl));
  }
});
