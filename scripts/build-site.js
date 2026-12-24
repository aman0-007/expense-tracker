/* Builds the website into dist/: the page in website/, plus the real app in dist/demo as a live demo.
   Usage: node scripts/build-site.js [path/to/signed.apk]  Without an APK the page says the download is on its way. */
import { createHash } from "node:crypto";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

process.chdir(fileURLToPath(new URL("..", import.meta.url)));
const APP_FILES = ["index.html", "css", "js", "assets", "manifest.json"];
const apk = process.argv[2];
const { version } = JSON.parse(fs.readFileSync("package.json", "utf8"));

function replaceOnce(text, from, to) {
    if (text.split(from).length !== 2) throw new Error(`Expected exactly one "${from}"`);
    return text.replace(from, () => to);
}

fs.rmSync("dist", { recursive: true, force: true });
fs.cpSync("website", "dist", { recursive: true });
for (const file of APP_FILES) fs.cpSync(file, `dist/demo/${file}`, { recursive: true });
fs.renameSync("dist/demo.js", "dist/demo/demo.js");

const demoPage = fs.readFileSync("dist/demo/index.html", "utf8");
const appScript = `<script defer src="js/app.js"></script>`;
fs.writeFileSync("dist/demo/index.html", replaceOnce(demoPage, appScript, `${appScript}\n    <script defer src="demo.js"></script>`));

const values = { VERSION: version, APK_STATE: "missing", APK_SIZE: "", APK_HASH: "" };
if (apk) {
    const content = fs.readFileSync(apk);
    fs.writeFileSync("dist/ExpenseTracker.apk", content);
    values.APK_STATE = "ready";
    values.APK_SIZE = `${(content.length / 1024 / 1024).toFixed(1)} MB`;
    values.APK_HASH = createHash("sha256").update(content).digest("hex");
}
const page = fs.readFileSync("dist/index.html", "utf8").replace(/{{(\w+)}}/g, (_, name) => {
    if (!(name in values)) throw new Error(`Unknown placeholder ${name}`);
    return values[name];
});
fs.writeFileSync("dist/index.html", page);
console.log(`Website ${version} built in dist/ (${apk ? "with" : "without"} the APK)`);
