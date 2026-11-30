import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const webRoot = new URL("../", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const read = (file) => readFileSync(join(webRoot, file), "utf8");

const TYPES = [
  "splash", "auth", "video", "book", "law", "report", "skeleton-cards",
  "skeleton-table", "search", "exam", "save", "upload", "ai", "circular",
  "dots", "success", "error",
];

test("all 17 contextual loaders are defined in the shared controller", () => {
  const js = read("public/js/loaders.js");
  for (const type of TYPES) {
    assert.match(js, new RegExp(`"${type}":`), `missing template: ${type}`);
  }
  assert.match(js, /window\.AlZainLoaders\s*=/);
});

test("loader styles are isolated from app classes", () => {
  const css = read("public/css/loaders.css");
  assert.match(css, /#az-loader-root\b/);
  assert.match(css, /\.az-ld-inline\b/);
  assert.doesNotMatch(css, /(?<![-\w])\.book(?![-\w])/);
  assert.doesNotMatch(css, /(?<![-\w])\.dot(?![-\w])/);
  assert.match(css, /--az-gold\b/);
  assert.match(css, /@keyframes az-/);
  assert.match(css, /prefers-reduced-motion/);
});

test("every HTML page loads the shared loader assets and the new splash", () => {
  const dir = webRoot;
  const walk = (folder) => {
    for (const name of readdirSync(folder)) {
      if (name === "dist" || name === "node_modules") continue;
      const full = join(folder, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (name.endsWith(".html")) {
        const rel = relative(webRoot, full).replace(/\\/g, "/");
        const html = readFileSync(full, "utf8");
        assert.match(html, /css\/loaders\.css/, `${rel}: missing loaders.css`);
        assert.match(html, /js\/loaders\.js/, `${rel}: missing loaders.js`);
        assert.match(html, /class="splash-main"/, `${rel}: missing branded splash`);
      }
    }
  };
  walk(dir);
});

test("each loader is wired to its own scenario", () => {
  const expectations = [
    ["src/pages/login.js", /showLoader\("auth"/],
    ["src/pages/student/lecture.js", /runLoader\(\s*"video"/],
    ["src/pages/library.js", /"law"\s*:/],
    ["src/pages/library.js", /inlineLoader\("search"/],
    ["src/pages/owner/report.js", /"report"/],
    ["src/pages/owner/students.js", /inlineLoader\(\s*"skeleton-cards"/],
    ["src/pages/teacher/results.js", /inlineLoader\("skeleton-table"/],
    ["src/pages/student/exam.js", /runLoader\(\s*"exam"/],
    ["src/pages/student/exam.js", /showLoader\("save"/],
    ["src/pages/student/assignments.js", /"upload"/],
    ["src/pages/ai-assistant.js", /inlineLoader\("ai"/],
    ["src/pages/owner/dashboard.js", /runLoader\("circular"/],
    ["src/pages/library-manage.js", /showLoader\(file \? "upload" : "dots"/],
    ["src/pages/student/assignments.js", /loaderSuccess\(/],
    ["src/pages/login.js", /loaderError\(/],
  ];
  for (const [file, pattern] of expectations) {
    assert.match(read(file), pattern, `${file}: missing ${pattern}`);
  }
});
