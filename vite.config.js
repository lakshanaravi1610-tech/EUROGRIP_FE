import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

/* Writes service-worker.js with the list of built files, so the app can open without a connection. */
function serviceWorker() {
  return {
    name: "eurogrip-service-worker",
    apply: "build",
    generateBundle(_options, bundle) {
      const publicFiles = readdirSync(new URL("./public", import.meta.url));
      const files = [...new Set([
        "/index.html",
        ...Object.keys(bundle).map((name) => `/${name}`),
        ...publicFiles.map((name) => `/${name}`),
      ])];
      const template = read("./src/sw.js");
      const hash = createHash("sha256").update(template).update(read("./index.html")).update(files.join());
      publicFiles.forEach((name) => hash.update(read(`./public/${name}`)));
      this.emitFile({
        type: "asset",
        fileName: "service-worker.js",
        source: template
          .replace("__VERSION__", hash.digest("hex").slice(0, 12))
          .replace("__PRECACHE__", JSON.stringify(files)),
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), serviceWorker()],
  // `vite preview` reuses this proxy.
  server: { proxy: { "/api": process.env.BACKEND_URL || "http://localhost:8080" } },
});
