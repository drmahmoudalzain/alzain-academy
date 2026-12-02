import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const webRoot = new URL("../", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const read = (file) => readFileSync(join(webRoot, file), "utf8");
const { tabsFor } = await import("../src/lib/navigation.js");

test("mobile tab bar has four primary destinations plus more", () => {
  for (const portal of ["owner", "teacher", "assistant", "student"]) {
    const tabs = tabsFor(portal, { track: "bachelor_m" });
    assert.equal(tabs.length, 4, `${portal}: expected four primary tabs`);
    for (const tab of tabs) {
      assert.match(tab.href, /\.html$/);
      assert.ok(tab.label);
      assert.ok(tab.icon);
    }
  }
});

test("student tab bar follows the assessment track", () => {
  const examTabs = tabsFor("student", { track: "bachelor_m" });
  const assignmentTabs = tabsFor("student", { track: "grad" });
  assert.ok(examTabs.some((tab) => tab.href.endsWith("/student/exams.html")));
  assert.ok(!examTabs.some((tab) => tab.href.endsWith("/student/assignments.html")));
  assert.ok(assignmentTabs.some((tab) => tab.href.endsWith("/student/assignments.html")));
  assert.ok(!assignmentTabs.some((tab) => tab.href.endsWith("/student/exams.html")));
});

test("the shared shell renders the bottom navigation and more control", () => {
  const layout = read("src/lib/layout.js");
  assert.match(layout, /ui-shell-tabbar/);
  assert.match(layout, /ui-shell-tabbar-inner/);
  assert.match(layout, /tabMoreBtn/);
  assert.match(layout, /app--tabbar/);
  assert.match(layout, /syncActiveNav/);
});

test("shared UI styles are imported by the portal base stylesheet", () => {
  for (const file of [
    "public/css/ui/tokens.css",
    "public/css/ui/base.css",
    "public/css/ui/components.css",
    "public/css/ui/shell.css",
  ]) {
    assert.ok(existsSync(join(webRoot, file)), `missing ${file}`);
  }
  const css = read("public/css/views/student-dashboard.css");
  assert.match(css, /@import url\("\.\.\/ui\/tokens\.css"\)/);
  assert.match(css, /@import url\("\.\.\/ui\/components\.css"\)/);
  assert.match(css, /@import url\("\.\.\/ui\/shell\.css"\)/);
});

test("shared tokens and components use the academy identity", () => {
  const tokens = read("public/css/ui/tokens.css");
  const components = read("public/css/ui/components.css");
  const shell = read("public/css/ui/shell.css");
  assert.match(tokens, /--ui-brand:\s*var\(--navy/);
  assert.match(tokens, /--ui-gold:\s*var\(--gold/);
  assert.match(components, /\.ui-btn--primary/);
  assert.match(components, /\.ui-hero-stat/);
  assert.match(components, /\.ui-table/);
  assert.match(shell, /\.ui-shell-tabbar/);
  assert.match(shell, /\.ui-shell-tab\.is-active/);
});
