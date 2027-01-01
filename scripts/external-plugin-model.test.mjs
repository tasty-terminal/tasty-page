import assert from "node:assert/strict";
import { test } from "node:test";
import { readExternalUrl } from "../vendor/ui_kits/terminal/overlays/hub_external_model.js";
import { HUB_PLUGINS_COPY } from "../vendor/ui_kits/terminal/overlays/hub_plugins_copy.js";

test("external details require an absolute HTTPS URL", () => {
  for (const value of [null, undefined, ""]) assert.deepEqual(readExternalUrl(value), { ok: false, why: "missing" });
  for (const value of ["http://files.example/", "file:///plugin", "javascript:void(0)"]) {
    assert.deepEqual(readExternalUrl(value), { ok: false, why: "not-https" });
  }
  for (const value of [42, "/release", "https://", "https:files.example", "https:///path", "https://bad host.example"]) {
    assert.deepEqual(readExternalUrl(value), { ok: false, why: "malformed" });
  }
  assert.deepEqual(readExternalUrl("HTTPS://Files.example:8443/path"), {
    ok: true, host: "files.example", href: "https://files.example:8443/path",
  });
});

test("the host excludes userinfo and displays international names in ASCII", () => {
  assert.deepEqual(readExternalUrl("https://hub.example@other.example/plugin"), {
    ok: true, host: "other.example", href: "https://hub.example@other.example/plugin",
  });
  assert.deepEqual(readExternalUrl("https://bücher.example/本"), {
    ok: true, host: "xn--bcher-kva.example", href: "https://xn--bcher-kva.example/%E6%9C%AC",
  });
});

test("each external plugin key has four translations and only read_failed takes a reason", () => {
  const keys = "install reading read_failed title risk verification approval publisher id version host url continue missing invalid".split(" ");
  for (const key of keys) {
    const row = HUB_PLUGINS_COPY["hub.plugins.external_" + key];
    for (const lang of ["en", "ko", "ja", "zh-Hans"]) {
      assert.ok(row?.[lang]?.trim(), key + " " + lang);
      assert.equal(row[lang].split("{}").length - 1, key === "read_failed" ? 1 : 0, key + " " + lang);
    }
  }
});
