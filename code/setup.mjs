import { mkdirSync, copyFileSync, readdirSync } from "node:fs";
const dest = "public/ocr/";
mkdirSync(dest, { recursive: true });
function asset(path) {
  copyFileSync("node_modules/" + path, dest + path.split("/").pop());
}
asset("tesseract.js/dist/worker.min.js");
for (const file of readdirSync("node_modules/tesseract.js-core")) {
  if (file.endsWith("lstm.wasm.js")) asset("tesseract.js-core/" + file);
}
for (const lang of ["eng", "hye"])
  asset(
    "@tesseract.js-data/" +
      lang +
      "/4.0.0_best_int/" +
      lang +
      ".traineddata.gz",
  );
