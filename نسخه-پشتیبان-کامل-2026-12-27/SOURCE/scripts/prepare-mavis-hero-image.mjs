import { spawnSync } from "node:child_process";
import { stat } from "node:fs/promises";

const input = "public/mavis-offline/mavis-welcome-hero.webp";
const source = await stat(input).catch(() => null);
if (!source?.isFile()) {
  throw new Error("The original MAVIS welcome hero image is missing.");
}

const variants = [
  { width: 780, height: 1170, quality: 72 },
  { width: 420, height: 630, quality: 80 },
];
const outputs = [];

for (const variant of variants) {
  const output = `public/mavis-offline/mavis-welcome-hero-${variant.width}.webp`;
  const result = spawnSync(
    "npx",
    [
      "--yes",
      "sharp-cli@6.1.0",
      "--input",
      input,
      "--output",
      output,
      "--format",
      "webp",
      "--quality",
      String(variant.quality),
      "resize",
      String(variant.width),
      String(variant.height),
    ],
    { stdio: "inherit" },
  );

  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`MAVIS hero ${variant.width}px WebP conversion failed.`);
  }

  const optimized = await stat(output).catch(() => null);
  if (!optimized?.isFile() || optimized.size === 0 || optimized.size >= source.size) {
    throw new Error(`MAVIS hero ${variant.width}px variant is missing, empty, or not smaller than the original.`);
  }

  outputs.push({ output, size: optimized.size });
  console.log(`Prepared MAVIS hero variant: ${output} (${optimized.size} bytes).`);
}

if (outputs[1].size >= outputs[0].size) {
  throw new Error("The 420px MAVIS hero variant must be smaller than the 780px variant.");
}
const total = outputs.reduce((sum, item) => sum + item.size, 0);
if (total >= source.size) {
  throw new Error(`Responsive MAVIS variants (${total} bytes) must total less than the original (${source.size} bytes).`);
}

const reduction = ((1 - total / source.size) * 100).toFixed(1);
console.log(`Prepared responsive MAVIS hero assets: ${source.size} -> ${total} bytes total (${reduction}% smaller).`);
