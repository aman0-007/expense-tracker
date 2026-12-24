/* Writes the PNG icons from assets/icon.svg. The Android icon is drawn separately, as vectors, in
   android/app/src/main/res/drawable/ic_launcher_*.xml. */
import fs from "node:fs";
import sharp from "sharp";

const rounded = fs.readFileSync("assets/icon.svg", "utf8");
const square = rounded.replace(' rx="116"', ""); // iOS and maskable icons get their corners from the system

for (const [name, size, svg] of [
    ["icon-512.png", 512, square],
    ["icon-192.png", 192, square],
    ["apple-touch-icon.png", 180, square]
]) {
    await sharp(Buffer.from(svg)).resize(size, size).png().toFile(`assets/${name}`);
    console.log(`assets/${name}`);
}
