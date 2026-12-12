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
    "80",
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

const reduction = ((1 - optimized.size / source.size) * 100).toFixed(1);
console.log(
  `Prepared hero WebP: ${source.size} -> ${optimized.size} bytes (${reduction}% smaller).`,
);

for (const variant of [
  { width: 384, quality: 75 },
  { width: 540, quality: 75 },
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

for (const width of [384, 540, 720]) {
  const webpOutput = width === 720
    ? output
    : `public/images/lawyer-${width}.webp`;
  const avifOutput = `public/images/lawyer-${width}.avif`;
  const avifResult = spawnSync(
    "npx",
    [
      "--yes",
      "sharp-cli@6.1.0",
      "--input",
      input,
      "--output",
      avifOutput,
      "--format",
      "avif",
      "--quality",
      "55",
      "--reductionEffort",
      "6",
      "resize",
      String(width),
      String(width),
    ],
    { stdio: "inherit" },
  );

  if (avifResult.error) throw avifResult.error;
  if (avifResult.status !== 0) {
    throw new Error(`Hero image ${width}px AVIF conversion failed.`);
  }

  const [webpFile, avifFile] = await Promise.all([
    stat(webpOutput).catch(() => null),
    stat(avifOutput).catch(() => null),
  ]);
  if (!webpFile?.isFile() || !avifFile?.isFile() || avifFile.size === 0) {
    throw new Error(`Hero image ${width}px AVIF/WebP output is missing or empty.`);
  }
  if (avifFile.size >= webpFile.size) {
    throw new Error(
      `Hero image ${width}px AVIF (${avifFile.size} bytes) is not smaller than WebP (${webpFile.size} bytes).`,
    );
  }

  const reduction = ((1 - avifFile.size / webpFile.size) * 100).toFixed(1);
  console.log(
    `Prepared responsive AVIF hero variant: ${avifOutput} (${avifFile.size} bytes, ${reduction}% smaller than WebP).`,
  );
}
