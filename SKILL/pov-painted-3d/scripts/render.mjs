#!/usr/bin/env node
// Zero-Dependency Deterministic Three.js Headless Chrome/Edge CDP Renderer -> PNG Stills / FFmpeg MP4
// Usage:
//   node render.mjs audit  <episodeDir> [--step 0.2 --min-overlap 2.0]
//   node render.mjs stills <episodeDir> --at 1.5,5.5,10.0 --out <outDir> [--width 1080 --height 1920]
//   node render.mjs video  <episodeDir> --out <out.mp4> [--width 1080 --height 1920 --fps 30 --from 0 --to 18 --audio <wav> --check-collisions]

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const KIT_DIR = path.resolve(__dirname, "..", "kit");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".wav": "audio/wav",
  ".mp3": "audio/mpeg",
};

function parseArgs(argv) {
  const mode = argv[0];
  const epDir = path.resolve(argv[1] || ".");
  const flags = {};
  for (let i = 2; i < argv.length; i++) {
    if (argv[i].startsWith("--")) {
      const k = argv[i].slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith("--")) flags[k] = true;
      else {
        flags[k] = next;
        i++;
      }
    }
  }
  return { mode, epDir, flags };
}

function findBrowser(explicit) {
  if (explicit && fs.existsSync(explicit)) return explicit;
  const candidates =
    process.platform === "win32"
      ? [
          "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
          "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
          "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
          "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
        ]
      : process.platform === "darwin"
      ? [
          "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
          "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
        ]
      : ["/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error("Chrome or Edge executable not found. Pass --browser <path>.");
}

function startStaticServer(epDir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
      let filePath;
      if (urlPath.startsWith("/kit/")) {
        filePath = path.join(KIT_DIR, urlPath.slice(5));
      } else {
        const clean = urlPath === "/" ? "/index.html" : urlPath;
        filePath = path.join(epDir, clean);
      }
      const norm = path.normalize(filePath);
      if (!norm.startsWith(epDir) && !norm.startsWith(KIT_DIR)) {
        res.writeHead(403);
        res.end("Forbidden");
        return;
      }
      fs.readFile(norm, (err, data) => {
        if (err) {
          res.writeHead(404);
          res.end(`Not found: ${urlPath}`);
          return;
        }
        const ext = path.extname(norm).toLowerCase();
        res.writeHead(200, {
          "Content-Type": MIME[ext] || "application/octet-stream",
          "Cache-Control": "no-store",
        });
        res.end(data);
      });
    });
    server.listen(0, "127.0.0.1", () => {
      resolve({ server, port: server.address().port });
    });
  });
}

async function waitForDevTools(port, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (r.ok) {
        const list = await r.json();
        const page = list.find((t) => t.type === "page" && t.webSocketDebuggerUrl);
        if (page) return page.webSocketDebuggerUrl;
      }
    } catch {}
    await new Promise((r) => setTimeout(r, 120));
  }
  throw new Error("Timed out waiting for headless Chrome DevTools endpoint.");
}

class CdpClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
  }
  async connect() {
    this.ws = new WebSocket(this.wsUrl);
    await new Promise((res, rej) => {
      this.ws.addEventListener("open", res, { once: true });
      this.ws.addEventListener("error", rej, { once: true });
    });
    this.ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { res, rej } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) rej(new Error(`CDP ${msg.error.code}: ${msg.error.message}`));
        else res(msg.result);
      } else if (msg.method && this.listeners.has(msg.method)) {
        for (const fn of this.listeners.get(msg.method)) fn(msg.params);
      }
    });
  }
  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, []);
    this.listeners.get(method).push(fn);
  }
  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((res, rej) => {
      this.pending.set(id, { res, rej });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async evalExpr(expression, awaitPromise = true) {
    const out = await this.send("Runtime.evaluate", {
      expression,
      awaitPromise,
      returnByValue: true,
    });
    if (out.exceptionDetails) {
      throw new Error(`Page error: ${out.exceptionDetails.text} ${JSON.stringify(out.exceptionDetails.exception || {})}`);
    }
    return out.result?.value;
  }
  close() {
    try {
      this.ws?.close();
    } catch {}
  }
}

async function main() {
  const { mode, epDir, flags } = parseArgs(process.argv.slice(2));
  if (!mode || !["audit", "stills", "video"].includes(mode)) {
    console.error("Usage: node render.mjs <audit|stills|video> <episodeDir> [options]");
    process.exit(1);
  }

  const width = Number(flags.width || 1080);
  const height = Number(flags.height || 1920);
  const fps = Number(flags.fps || 30);
  const browserBin = findBrowser(flags.browser);

  const { server, port } = await startStaticServer(epDir);
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "pov3d-chrome-"));
  const debugPort = 29000 + Math.floor(Math.random() * 15000);

  const glFlags =
    process.env.GL === "swiftshader" || flags.swiftshader
      ? ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
      : ["--enable-gpu", "--ignore-gpu-blocklist"];

  const chromeArgs = [
    "--headless=new",
    `--remote-debugging-port=${debugPort}`,
    `--user-data-dir=${userDataDir}`,
    `--window-size=${width},${height}`,
    "--hide-scrollbars",
    "--mute-audio",
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-background-timer-throttling",
    "--disable-renderer-backgrounding",
    ...glFlags,
    "about:blank",
  ];

  const chrome = spawn(browserBin, chromeArgs, { stdio: ["ignore", "pipe", "pipe"] });
  chrome.stdout?.resume();
  chrome.stderr?.resume();
  let cdp;

  try {
    const wsUrl = await waitForDevTools(debugPort);
    cdp = new CdpClient(wsUrl);
    await cdp.connect();

    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    cdp.on("Runtime.consoleAPICalled", (p) => {
      if (p.type === "error" || p.type === "warning") {
        console.error(`[browser:${p.type}]`, p.args.map((a) => a.value ?? a.description).join(" "));
      }
    });
    cdp.on("Runtime.exceptionThrown", (p) => {
      console.error("[browser:exception]", p.exceptionDetails.text, p.exceptionDetails.exception?.description || "");
    });

    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: false,
    });

    const pageUrl = `http://127.0.0.1:${port}/index.html?render=1&w=${width}&h=${height}`;
    await cdp.send("Page.navigate", { url: pageUrl });

    // Wait for episode ready + Three.js renderAt registration
    const waitStart = Date.now();
    while (true) {
      const ok = await cdp.evalExpr("Boolean(window.renderAt && window.ready)");
      if (ok) break;
      if (Date.now() - waitStart > 25000) throw new Error("Timed out waiting for window.renderAt/window.ready");
      await new Promise((r) => setTimeout(r, 150));
    }
    await cdp.evalExpr("window.ready");

    const capturePng = async () => {
      const { data } = await cdp.send("Page.captureScreenshot", {
        format: "png",
        clip: { x: 0, y: 0, width, height, scale: 1 },
      });
      return Buffer.from(data, "base64");
    };

    const runCollisionSweep = async (stepSec = 0.2, minOverlapCm = 2.0) => {
      const hasAudit = await cdp.evalExpr("typeof window.__povAuditCollisions === 'function'");
      if (!hasAudit) {
        console.warn("WARN: window.__povAuditCollisions not exposed; skipping collision sweep.");
        return { frames: 0, violations: [] };
      }
      const dur = Number(await cdp.evalExpr("window.DURATION || 10"));
      const violations = [];
      let frames = 0;
      for (let t = 0; t <= dur + 1e-6; t += stepSec) {
        const tc = Math.min(dur, t);
        const hits = await cdp.evalExpr(
          `(() => { window.renderAt(${tc.toFixed(4)}); return window.__povAuditCollisions(${Number(minOverlapCm)}); })()`
        );
        frames++;
        if (Array.isArray(hits) && hits.length > 0) {
          for (const h of hits) violations.push({ t: +tc.toFixed(2), ...h });
        }
      }
      return { frames, violations };
    };

    if (mode === "audit") {
      const stepSec = Number(flags.step || 0.2);
      const minOverlapCm = Number(flags["min-overlap"] || 2.0);
      const { frames, violations } = await runCollisionSweep(stepSec, minOverlapCm);
      if (violations.length > 0) {
        console.error(`COLLISION AUDIT FAIL: ${violations.length} overlap(s) across ${frames} sampled frames!`);
        for (const v of violations.slice(0, 40)) {
          console.error(
            `  t=${v.t.toFixed(2)}s | ${v.actor} (${v.pose}) <-> ${v.obstacle} [${v.tag}] | overlap=${v.overlapCm.join("x")} cm`
          );
        }
        if (violations.length > 40) console.error(`  ... and ${violations.length - 40} more`);
        process.exitCode = 1;
      } else {
        console.log(`COLLISION AUDIT PASS: 0 overlaps across ${frames} sampled frames (step=${stepSec}s, threshold=${minOverlapCm}cm)`);
      }
    } else if (mode === "stills") {
      if (flags["check-collisions"]) {
        const { frames, violations } = await runCollisionSweep(Number(flags.step || 0.25), Number(flags["min-overlap"] || 2.0));
        if (violations.length > 0) {
          throw new Error(`Collision gate failed (${violations.length} overlaps across ${frames} frames). Run 'node render.mjs audit' for details.`);
        }
      }
      const outDir = path.resolve(flags.out || path.join(epDir, "stills"));
      fs.mkdirSync(outDir, { recursive: true });
      const times = String(flags.at || "0")
        .split(",")
        .map((s) => Number(s.trim()))
        .filter((n) => !Number.isNaN(n));
      for (const t of times) {
        const t0 = Date.now();
        await cdp.evalExpr(`(async () => { window.renderAt(${t}); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); return true; })()`);
        const png = await capturePng();
        const tag = t.toFixed(2).padStart(6, "0");
        const outPath = path.join(outDir, `still_t${tag}.png`);
        fs.writeFileSync(outPath, png);
        console.log(`still t=${t.toFixed(2)}s -> ${outPath} (${Date.now() - t0} ms)`);
      }
    } else if (mode === "video") {
      if (flags["check-collisions"]) {
        const { frames, violations } = await runCollisionSweep(Number(flags.step || 0.25), Number(flags["min-overlap"] || 2.0));
        if (violations.length > 0) {
          throw new Error(`Collision gate failed (${violations.length} overlaps across ${frames} frames). Run 'node render.mjs audit' for details.`);
        }
      }
      const outFile = path.resolve(flags.out || "render.mp4");
      fs.mkdirSync(path.dirname(outFile), { recursive: true });
      const dur = Number(await cdp.evalExpr("window.DURATION || 10"));
      const from = Number(flags.from || 0);
      const to = Math.min(Number(flags.to || dur), dur);
      const f0 = Math.round(from * fps);
      const f1 = Math.floor(to * fps);
      const audioPath = flags.audio ? path.resolve(flags.audio) : null;

      const ffArgs = [
        "-y",
        "-v",
        "error",
        "-f",
        "image2pipe",
        "-framerate",
        String(fps),
        "-c:v",
        "png",
        "-i",
        "-",
      ];
      if (audioPath && fs.existsSync(audioPath)) {
        ffArgs.push("-i", audioPath, "-map", "0:v:0", "-map", "1:a:0", "-c:a", "aac", "-b:a", "192k", "-shortest");
      }
      ffArgs.push(
        "-c:v",
        "libx264",
        "-preset",
        flags.preset || "medium",
        "-crf",
        String(flags.crf || 17),
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        outFile
      );

      const ff = spawn("ffmpeg", ffArgs, { stdio: ["pipe", "inherit", "inherit"] });
      const tStart = Date.now();
      for (let f = f0; f < f1; f++) {
        const t = f / fps;
        await cdp.evalExpr(`window.renderAt(${t.toFixed(6)})`, false);
        const buf = await capturePng();
        if (!ff.stdin.write(buf)) {
          await new Promise((r) => ff.stdin.once("drain", r));
        }
        if ((f - f0) % fps === 0 || f === f1 - 1) {
          const done = f - f0 + 1;
          const total = f1 - f0;
          const msPer = ((Date.now() - tStart) / done).toFixed(0);
          console.log(`frame ${done}/${total} (t=${t.toFixed(2)}s) — ${msPer} ms/frame`);
        }
      }
      ff.stdin.end();
      const exitCode = await new Promise((r) => ff.on("close", r));
      if (exitCode !== 0) throw new Error(`FFmpeg exited with code ${exitCode}`);
      console.log(`DONE -> ${outFile}`);
    }
  } finally {
    try { await cdp?.send("Browser.close"); } catch {}
    cdp?.close();
    try { chrome.kill(); } catch {}
    server.close();
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch {}
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
