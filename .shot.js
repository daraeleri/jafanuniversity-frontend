/* Temporary CDP screenshot helper — spawns headless Chrome, waits out the
 * ~11s loading-screen intro, captures a viewport screenshot.
 *
 * usage: node .shot.js <url> <outPng> <width> <height> [waitMs=16000]
 */
const { spawn } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";

const url = process.argv[2];
const out = process.argv[3];
const width = Number(process.argv[4] || 1512);
const height = Number(process.argv[5] || 745);
const waitMs = Number(process.argv[6] || 16000);
const hoverSel = process.argv[7] === "sel" ? process.argv[8] : null;
const hoverX = Number(process.argv[7] || 0);
const hoverY = Number(process.argv[8] || 0);
const mobile = width < 600;
const PORT = 9300 + Math.floor(Math.random() * 600);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "chrome-shot-"));
  const chrome = spawn(
    CHROME,
    [
      "--headless=new",
      "--remote-debugging-port=" + PORT,
      `--user-data-dir=${userDataDir}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-gpu",
      "--hide-scrollbars",
      "about:blank",
    ],
    { stdio: "ignore" }
  );

  let target = null;
  for (let i = 0; i < 60 && !target; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      const list = await res.json();
      target = list.find((t) => t.type === "page") || null;
    } catch {
      /* retry */
    }
    if (!target) await sleep(250);
  }
  if (!target) {
    chrome.kill();
    throw new Error("no devtools target");
  }

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => {
    ws.onopen = res;
    ws.onerror = rej;
  });

  let nextId = 0;
  const pending = new Map();
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id)(msg.result);
      pending.delete(msg.id);
    }
  };
  const send = (method, params = {}) =>
    new Promise((res) => {
      const id = ++nextId;
      pending.set(id, res);
      ws.send(JSON.stringify({ id, method, params }));
    });

  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: 1,
    mobile,
  });
  await send("Page.navigate", { url });
  await sleep(waitMs);

  let target2 = { x: hoverX, y: hoverY };
  if (hoverSel) {
    const ev = await send("Runtime.evaluate", {
      expression: `(() => { const el = document.querySelector(${JSON.stringify(hoverSel)}); if (!el) return null; const b = el.getBoundingClientRect(); return JSON.stringify({ x: b.left + b.width / 2, y: b.top + b.height / 2 }); })()`,
      returnByValue: true,
    });
    const val = ev.result && ev.result.value;
    console.log("hover target", hoverSel, val);
    if (val) target2 = JSON.parse(val);
  }
  if (target2.x && target2.y) {
    await send("Input.dispatchMouseEvent", {
      type: "mouseMoved",
      x: target2.x,
      y: target2.y,
      buttons: 0,
    });
    await sleep(1200);
    const chk = await send("Runtime.evaluate", {
      expression: `(() => { const el = document.elementFromPoint(${target2.x}, ${target2.y}); return el ? el.tagName + '|' + (el.textContent || '').slice(0, 40) : 'none'; })()`,
      returnByValue: true,
    });
    console.log("element at point:", chk.result && chk.result.value);
  }
  const shot = await send("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(out, Buffer.from(shot.data, "base64"));
  console.log("saved", out);

  ws.close();
  chrome.kill();
  try {
    fs.rmSync(userDataDir, { recursive: true, force: true });
  } catch {
    /* chrome may still hold the profile dir — ignore */
  }
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
