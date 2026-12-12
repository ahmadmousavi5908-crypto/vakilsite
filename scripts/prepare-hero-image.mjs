import { spawnSync } from "node:child_process";
import { stat } from "node:fs/promises";

const input = "public/images/lawyer.jpg";
const output = "public/images/lawyer.webp";

const source = await stat(input).catch(() => null);
if (!source?.isFile()) {
  throw new Error("The original lawyer hero image is missing.");
}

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
    "60",
    "resize",
    "720",
    "720",
  ],
  { stdio: "inherit" },
);

if (result.error) throw result.error;
if (result.status !== 0) {
  throw new Error("Hero image WebP conversion failed.");
}

const optimized = await stat(output).catch(() => null);
if (!optimized?.isFile() || optimized.size === 0) {
  throw new Error("Hero image conversion did not produce a valid output file.");
}
if (optimized.size >= source.size) {
  throw new Error(
    `Optimized hero image (${optimized.size} bytes) is not smaller than source (${source.size} bytes).`,
  );
}
if (optimized.size > 34000) {
  throw new Error(
    `Optimized hero image (${optimized.size} bytes) exceeds the 34,000-byte mobile LCP budget.`,
  );
}

const reduction = ((1 - optimized.size / source.size) * 100).toFixed(1);
console.log(
  `Prepared hero WebP: ${source.size} -> ${optimized.size} bytes (${reduction}% smaller).`,
);

for (const variant of [
  { width: 384, quality: 60 },
  { width: 540, quality: 60 },
]) {
  const variantOutput = `public/images/lawyer-${variant.width}.webp`;
  const variantResult = spawnSync(
    "npx",
    [
      "--yes",
      "sharp-cli@6.1.0",
      "--input",
      input,
      "--output",
      variantOutput,
      "--format",
      "webp",
      "--quality",
      String(variant.quality),
      "resize",
      String(variant.width),
      String(variant.width),
    ],
    { stdio: "inherit" },
  );

  if (variantResult.error) throw variantResult.error;
  if (variantResult.status !== 0) {
    throw new Error(`Hero image ${variant.width}px variant conversion failed.`);
  }

  const variantFile = await stat(variantOutput).catch(() => null);
  if (!variantFile?.isFile() || variantFile.size === 0 || variantFile.size >= optimized.size) {
    throw new Error(`Hero image ${variant.width}px variant is missing, empty, or not smaller than the 720px source.`);
  }

  console.log(`Prepared responsive hero variant: ${variantOutput} (${variantFile.size} bytes).`);
}
