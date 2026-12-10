import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export function findBrowser() {
  const local = process.env.LOCALAPPDATA ?? "";
  const candidates = [
    process.env.SHOWCASE_BROWSER,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    local && join(local, "Google/Chrome/Application/chrome.exe"),
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ];
  return candidates.find((p) => p && existsSync(p)) ?? null;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.seq = 0;
    this.pending = new Map();
    this.waiters = [];
    this.listeners = [];
    ws.addEventListener("message", (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { ok, fail } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) fail(new Error(`${msg.error.message}`));
        else ok(msg.result);
      } else if (msg.method) {
        for (const l of this.listeners) l(msg);
        for (const w of [...this.waiters]) {
          if (w.method === msg.method && w.sessionId === msg.sessionId) {
            this.waiters.splice(this.waiters.indexOf(w), 1);
            w.ok(msg.params);
          }
        }
      }
    });
  }
  send(method, params = {}, sessionId) {
    const id = ++this.seq;
    this.ws.send(JSON.stringify({ id, method, params, sessionId }));
    return new Promise((ok, fail) => this.pending.set(id, { ok, fail }));
  }
  once(method, sessionId, timeoutMs) {
    return new Promise((ok, fail) => {
      const waiter = { method, sessionId, ok };
      this.waiters.push(waiter);
      setTimeout(() => {
        const i = this.waiters.indexOf(waiter);
        if (i >= 0) { this.waiters.splice(i, 1); fail(new Error(`${method} not seen in ${timeoutMs}ms`)); }
      }, timeoutMs).unref();   // a seen event must not keep the process alive until the timeout
    });
  }
}

export async function launch(browserPath = findBrowser(), flags = []) {
  if (!browserPath) throw new Error("no Chrome or Edge found; set SHOWCASE_BROWSER");
  const profile = mkdtempSync(join(tmpdir(), "showcase-profile-"));
  const proc = spawn(browserPath, [
    "--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`,
    "--no-first-run", "--no-default-browser-check", "--hide-scrollbars", "--mute-audio",
    "--disable-extensions", "--force-color-profile=srgb", "--disable-lcd-text", "--disable-breakpad", "--disable-crash-reporter",
    "--no-service-autorun", "--disable-background-networking", ...flags, "about:blank",
  ], { stdio: "ignore" });
  const portFile = join(profile, "DevToolsActivePort");
  for (let i = 0; i < 100 && !existsSync(portFile); i++) await sleep(100);
  if (!existsSync(portFile)) { proc.kill(); throw new Error("browser did not open a DevTools port"); }
  const [port, path] = readFileSync(portFile, "utf8").trim().split("\n");
  const ws = new WebSocket(`ws://127.0.0.1:${port}${path}`);
  await new Promise((ok, fail) => { ws.addEventListener("open", ok); ws.addEventListener("error", fail); });
  const cdp = new Cdp(ws);
  const exited = new Promise((r) => proc.once("exit", r));
  const close = async () => {
    try { await Promise.race([cdp.send("Browser.close"), sleep(3000)]); } catch {}
    ws.close();
    await Promise.race([exited, sleep(5000)]);
    if (proc.exitCode === null) { proc.kill(); await Promise.race([exited, sleep(3000)]); }
    if (process.platform === "win32") {
      await new Promise((r) => spawn("taskkill", ["/PID", String(proc.pid), "/T", "/F"], { stdio: "ignore" }).once("exit", r));
    }
    rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
  };
  return { cdp, close };
}

export async function evaluate(cdp, session, fn, arg, timeoutMs = 0) {
  let timer;
  const call = cdp.send("Runtime.evaluate", {
    expression: `(${fn.toString()})(${JSON.stringify(arg)})`,
    awaitPromise: true,
    returnByValue: true,
  }, session);
  const late = new Promise((_, fail) => { if (timeoutMs) timer = setTimeout(() => fail(new Error(`the page did not answer in ${timeoutMs / 1000} s`)), timeoutMs); });
  const { result, exceptionDetails } = await Promise.race([call, late]).finally(() => clearTimeout(timer));
  if (exceptionDetails) throw new Error(exceptionDetails.exception?.description?.split("\n")[0] ?? exceptionDetails.text);
  return result.value;
}
