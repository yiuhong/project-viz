/*
 * Headless Chrome helpers for the book PDF. No extra packages.
 */
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { cpSync, createReadStream, existsSync, mkdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const TYPES = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8",
    ".json": "application/json",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".svg": "image/svg+xml",
    ".pdf": "application/pdf",
    ".ttf": "font/ttf",
    ".woff": "font/woff",
    ".woff2": "font/woff2",
};

export function serve(root) {
    const rootResolved = path.resolve(root);
    return new Promise((resolve) => {
        const server = createServer((req, res) => {
            const url = new URL(req.url, "http://127.0.0.1");
            let pathname = decodeURIComponent(url.pathname);
            if (pathname.endsWith("/")) pathname += "index.html";
            const file = path.resolve(rootResolved, "." + pathname);
            if (!file.startsWith(rootResolved + path.sep) && file !== rootResolved) {
                res.writeHead(403);
                res.end();
                return;
            }
            if (!existsSync(file) || !statSync(file).isFile()) {
                res.writeHead(404);
                res.end("not found");
                return;
            }
            res.writeHead(200, {
                "Content-Type": TYPES[path.extname(file).toLowerCase()] || "application/octet-stream",
                "Cache-Control": "no-store",
            });
            createReadStream(file).pipe(res);
        });
        server.listen(0, "127.0.0.1", () => {
            const address = server.address();
            resolve({
                server,
                origin: `http://127.0.0.1:${address.port}`,
                close: () => new Promise((done) => server.close(() => done())),
            });
        });
    });
}

function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

function seedHyphenation(userData) {
    const src = path.join(path.dirname(fileURLToPath(import.meta.url)), "sources", "hyphen-data");
    mkdirSync(userData, { recursive: true });
    cpSync(src, path.join(userData, "hyphen-data"), { recursive: true });
}

export async function withChrome(fn, extraFlags = []) {
    const port = 9400 + Math.floor(Math.random() * 500);
    const userData = `/tmp/book-pdf-chrome-${port}`;
    /* Headless Chrome hyphenates only after its hyphen-data component is
       on disk. Seeding the profile makes `hyphens: auto` actually break
       English words. Background updates stay off so this copy is the one
       that loads. */
    seedHyphenation(userData);
    const proc = spawn("/usr/local/bin/google-chrome", [
        "--headless=new",
        "--no-first-run",
        "--no-default-browser-check",
        "--disable-background-networking",
        "--disable-dev-shm-usage",
        "--allow-insecure-localhost",
        "--hide-scrollbars",
        `--remote-debugging-port=${port}`,
        `--user-data-dir=${userData}`,
        ...extraFlags,
        "about:blank",
    ], { stdio: ["ignore", "pipe", "pipe"] });
    let log = "";
    proc.stderr.on("data", (chunk) => {
        log += chunk.toString();
        if (log.length > 8000) log = log.slice(-8000);
    });
    try {
        await waitForChrome(port);
        const cdp = await attachPage(port);
        try {
            return await fn(cdp);
        } finally {
            cdp.ws.close();
        }
    } catch (error) {
        error.message += log ? `\nChrome: ${log.slice(-1500)}` : "";
        throw error;
    } finally {
        proc.kill("SIGKILL");
    }
}

async function waitForChrome(port) {
    for (let i = 0; i < 60; i++) {
        try {
            const res = await fetch(`http://127.0.0.1:${port}/json/version`);
            if (res.ok) return;
        } catch (err) {
            /* retry */
        }
        await sleep(200);
    }
    throw new Error("Chrome did not open a debugging port");
}

async function attachPage(port) {
    const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    const page = list.find((item) => item.type === "page");
    if (!page) throw new Error("Chrome has no page target");
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
        ws.addEventListener("open", resolve);
        ws.addEventListener("error", reject);
    });
    let next = 0;
    const pending = new Map();
    const listeners = new Set();
    ws.addEventListener("message", (event) => {
        const message = JSON.parse(event.data);
        if (message.id && pending.has(message.id)) {
            const { resolve, reject } = pending.get(message.id);
            pending.delete(message.id);
            if (message.error) reject(new Error(JSON.stringify(message.error)));
            else resolve(message.result || {});
            return;
        }
        if (message.method) {
            for (const listener of listeners) listener(message);
        }
    });
    function send(method, params = {}) {
        const id = ++next;
        return new Promise((resolve, reject) => {
            pending.set(id, { resolve, reject });
            ws.send(JSON.stringify({ id, method, params }));
        });
    }
    function once(method, timeout = 45000) {
        return new Promise((resolve, reject) => {
            const timer = setTimeout(() => {
                listeners.delete(onMessage);
                reject(new Error(`Timed out waiting for ${method}`));
            }, timeout);
            function onMessage(message) {
                if (message.method !== method) return;
                clearTimeout(timer);
                listeners.delete(onMessage);
                resolve(message.params || {});
            }
            listeners.add(onMessage);
        });
    }
    await send("Page.enable");
    await send("Runtime.enable");
    return {
        ws,
        send,
        once,
        async evaluate(expression) {
            const result = await send("Runtime.evaluate", {
                expression,
                returnByValue: true,
                awaitPromise: true,
            });
            if (result.exceptionDetails) {
                throw new Error(JSON.stringify(result.exceptionDetails));
            }
            return result.result ? result.result.value : undefined;
        },
        async navigate(url) {
            const loaded = once("Page.loadEventFired");
            await send("Page.navigate", { url });
            await loaded;
            await this.evaluate("document.fonts && document.fonts.ready");
        },
        async screenshot(clip) {
            const shot = await send("Page.captureScreenshot", {
                format: "png",
                captureBeyondViewport: true,
                clip: {
                    x: clip.x,
                    y: clip.y,
                    width: clip.width,
                    height: clip.height,
                    scale: clip.scale || 1,
                },
            });
            return Buffer.from(shot.data, "base64");
        },
        async printPdf() {
            const printed = await send("Page.printToPDF", {
                paperWidth: 6,
                paperHeight: 9,
                marginTop: 0,
                marginBottom: 0,
                marginLeft: 0,
                marginRight: 0,
                printBackground: true,
                preferCSSPageSize: true,
                displayHeaderFooter: false,
            });
            return Buffer.from(printed.data, "base64");
        },
    };
}
