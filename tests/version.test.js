import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = path => fs.readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("the version is the same everywhere it is written", () => {
    const { version } = JSON.parse(read("package.json"));
    assert.equal(read("android/app/build.gradle").match(/versionName "(.+?)"/)[1], version);
    assert.equal(read("index.html").match(/Expense Tracker (\d[\d.]*)/)[1], version);
});
