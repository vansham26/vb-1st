const fs = require("node:fs");
const zlib = require("node:zlib");

const encoded = fs.readFileSync("site.zip.b64", "utf8").trim();
const archive = Buffer.from(encoded, "base64");
const endSignature = Buffer.from([0x50, 0x4b, 0x05, 0x06]);
const endOffset = archive.lastIndexOf(endSignature);

if (endOffset < 0) throw new Error("Invalid Ludo Duo source archive.");

const entries = archive.readUInt16LE(endOffset + 10);
let cursor = archive.readUInt32LE(endOffset + 16);
let html = null;

for (let i = 0; i < entries; i++) {
  if (archive.readUInt32LE(cursor) !== 0x02014b50) {
    throw new Error("Invalid ZIP central directory.");
  }

  const method = archive.readUInt16LE(cursor + 10);
  const compressedSize = archive.readUInt32LE(cursor + 20);
  const nameLength = archive.readUInt16LE(cursor + 28);
  const extraLength = archive.readUInt16LE(cursor + 30);
  const commentLength = archive.readUInt16LE(cursor + 32);
  const localOffset = archive.readUInt32LE(cursor + 42);
  const name = archive.toString("utf8", cursor + 46, cursor + 46 + nameLength);

  if (name === "LudoDuoOnline/index.html") {
    if (archive.readUInt32LE(localOffset) !== 0x04034b50) {
      throw new Error("Invalid Ludo Duo file header.");
    }

    const localNameLength = archive.readUInt16LE(localOffset + 26);
    const localExtraLength = archive.readUInt16LE(localOffset + 28);
    const dataOffset = localOffset + 30 + localNameLength + localExtraLength;
    const compressed = archive.subarray(dataOffset, dataOffset + compressedSize);

    if (method === 0) html = compressed;
    else if (method === 8) html = zlib.inflateRawSync(compressed);
    else throw new Error("Unsupported ZIP compression method: " + method);
    break;
  }

  cursor += 46 + nameLength + extraLength + commentLength;
}

if (!html) throw new Error("Ludo Duo index.html was not found in the source archive.");
const page = html.toString("utf8");
if (!page.includes("<title>Ludo Duo")) throw new Error("Extracted page did not pass validation.");

fs.mkdirSync("dist", { recursive: true });
fs.writeFileSync("dist/index.html", page);
console.log("Ludo Duo static site prepared in dist/");