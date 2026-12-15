#!/usr/bin/env node
// Interactive Local Preview Server for POV Painted-3D Episodes
// Usage: node preview.mjs <episodeDir> [--port 4173]
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const KIT_DIR = path.resolve(__dirname, "..", "kit");
const epDir = path.resolve(process.argv[2] || ".");
const portIdx = process.argv.indexOf("--port");
const port = portIdx > -1 ? Number(process.argv[portIdx + 1]) : 4173;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".wav": "audio/wav",
  ".mp3": "audio/mpeg",
};

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
  const filePath = urlPath.startsWith("/kit/")
    ? path.join(KIT_DIR, urlPath.slice(5))
    : path.join(epDir, urlPath === "/" ? "/index.html" : urlPath);
  const norm = path.normalize(filePath);
  if (!norm.startsWith(epDir) && !norm.startsWith(KIT_DIR)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }
  fs.readFile(norm, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
    const ext = path.extname(norm).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream", "Cache-Control": "no-store" });
    res.end(data);
  });
});

server.listen(port, "127.0.0.1", () => {
  console.log(`POV Painted-3D Preview running at: http://127.0.0.1:${port}/`);
  console.log(`Episode dir : ${epDir}`);
  console.log(`Shared kit  : ${KIT_DIR}`);
  console.log("Press Ctrl+C to stop.");
});
