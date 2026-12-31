import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("./check-deploy-tag.sh", import.meta.url));

function check(...args) {
  const result = spawnSync("bash", [script, ...args], { encoding: "utf8" });
  assert.ifError(result.error);
  return result;
}

test("accepts the latest release tag on HEAD", () => {
  const { status, stdout, stderr } = check("v0.18.0", "v0.18.0");
  assert.equal(status, 0, stderr);
  assert.match(stdout, /v0\.18\.0/);
});

test("reports both tags and how to retry when the release is behind main", () => {
  const { status, stderr } = check("v0.18.0", "v0.17.3");
  assert.equal(status, 1);
  assert.match(stderr, /^::error::/);
  assert.match(stderr, /v0\.18\.0/);
  assert.match(stderr, /v0\.17\.3/);
  assert.match(stderr, /rerun the Pages workflow on main/i);
});

test("rejects HEAD without a version tag", () => {
  for (const tags of ["", "\n\n"]) {
    const { status, stderr } = check(tags, "v0.18.0");
    assert.equal(status, 1);
    assert.match(stderr, /^::error::the HEAD of main has no version tag/);
  }
});

test("accepts a match among several tags on HEAD", () => {
  const { status, stderr } = check("v0.18.0\nv0.18.1", "v0.18.1");
  assert.equal(status, 0, stderr);
});

test("reports every tag when none matches the latest release", () => {
  const { status, stderr } = check("v0.17.3\nv0.18.0", "v0.18.1");
  assert.equal(status, 1);
  for (const tag of ["v0.17.3", "v0.18.0", "v0.18.1"]) assert.ok(stderr.includes(tag));
});

test("rejects a partial tag match", () => {
  assert.equal(check("v0.18.0", "v0.18").status, 1);
});

test("rejects an empty or null release tag", () => {
  for (const releaseTag of ["", "null"]) {
    const { status, stderr } = check("v0.18.0", releaseTag);
    assert.equal(status, 1);
    assert.match(stderr, /^::error::release\.json has no tagName/);
  }
});

test("prints usage when an argument is missing", () => {
  const { status, stderr } = check("v0.18.0");
  assert.equal(status, 2);
  assert.match(stderr, /^::error::Usage: check-deploy-tag\.sh <head-tags> <release-tag>/);
});
