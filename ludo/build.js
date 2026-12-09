const fs = require("node:fs");
const AdmZip = require("adm-zip");

const encoded = fs.readFileSync("site.zip.b64", "utf8").trim();
const archive = new AdmZip(Buffer.from(encoded, "base64"));
const entry = archive.getEntry("LudoDuoOnline/index.html");

if (!entry) {
  throw new Error("Ludo Duo index.html was not found in the source archive.");
}

fs.mkdirSync("dist", { recursive: true });
fs.writeFileSync("dist/index.html", entry.getData());
console.log("Ludo Duo static site prepared in dist/");