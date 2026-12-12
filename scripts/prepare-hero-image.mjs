import { spawnSync } from "node:child_process";
import { stat } from "node:fs/promises";

const input = "public/images/lawyer.jpg";
const source = await stat(input).catch(() => null);
if (!source?.isFile()) {
  throw new Error("The original lawyer hero image is missing.");
}

function convertImage({ output, format, quality, effort, width }) {
  const args = [
    "--yes",
    "sharp-cli@6.1.0",
    "--input",
    input,
    "--output",
    output,
    "--format",
    format,
    "--quality",
    String(quality),
    "--effort",
    String(effort),
    "resize",
    String(width),
    String(width),
  ];
  const result = spawnSync("npx", args, { stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`Hero image ${format.toUpperCase()} conversion failed at ${width}px.`);
  }
}

async function assertImage(output, { maxBytes, smallerThan, width }) {
  const file = await stat(output).catch(() => null);
  if (!file?.isFile() || file.size === 0 || file.size > maxBytes) {
    throw new Error(`${output} is missing, empty, or exceeds its ${maxBytes}-byte budget.`);
  }
  if (smallerThan && file.size >= smallerThan) {
    throw new Error(`${output} (${file.size} bytes) is not smaller than its comparison asset (${smallerThan} bytes).`);
  }
  console.log(`Prepared ${output}: ${file.size} bytes (${width}px).`);
  return file;
}

convertImage({ output: "public/images/lawyer.webp", format: "webp", quality: 60, effort: 4, width: 720 });
const webp = await assertImage("public/images/lawyer.webp", {
  maxBytes: 36000,
  smallerThan: source.size,
  width: 720,
});

for (const variant of [{ width: 384 }, { width: 540 }]) {
  const output = `public/images/lawyer-${variant.width}.webp`;
  convertImage({ output, format: "webp", quality: 60, effort: 4, width: variant.width });
  await assertImage(output, { maxBytes: webp.size - 1, width: variant.width });
}

convertImage({ output: "public/images/lawyer.avif", format: "avif", quality: 50, effort: 3, width: 720 });
const avif = await assertImage("public/images/lawyer.avif", {
  maxBytes: 30000,
  smallerThan: webp.size,
  width: 720,
});

for (const variant of [{ width: 384 }, { width: 540 }]) {
  const output = `public/images/lawyer-${variant.width}.avif`;
  convertImage({ output, format: "avif", quality: 50, effort: 3, width: variant.width });
  await assertImage(output, { maxBytes: avif.size - 1, width: variant.width });
}

console.log(
  `Hero AVIF saves ${webp.size - avif.size} bytes (${((1 - avif.size / webp.size) * 100).toFixed(1)}%) versus WebP at 720px.`,
);
