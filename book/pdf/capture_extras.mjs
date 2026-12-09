/*
 * Capture the extra book figures: later pages the chapter text already
 * walks through, cropped to the demonstration rather than the site chrome.
 *
 *   node book/pdf/capture_extras.mjs
 *
 * Chapter 1 sequences land in book/stills/ and are referenced from
 * chapter-1.html. Pass "chapter-1" to refresh only those.
 *
 * Chapters 2–4 use the same stills directory and the same panel model.
 * Pass "chapters" to refresh those frames. An optional third argument
 * refreshes one slug. The old lettered extra figures are not recaptured.
 */
import { spawnSync } from "node:child_process";
import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { serve, withChrome } from "./chrome.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const FIG = path.join(ROOT, "book", "pdf", "figures");
const STILLS = path.join(ROOT, "book", "stills");

function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

async function clipOf(cdp, selector) {
    const box = await cdp.evaluate(`(() => {
        const el = document.querySelector(${JSON.stringify(selector)});
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return {
            x: r.x + window.scrollX,
            y: r.y + window.scrollY,
            width: r.width,
            height: Math.max(r.height, el.scrollHeight),
        };
    })()`);
    if (!box || box.width < 20 || box.height < 20) {
        throw new Error(`No box for ${selector}`);
    }
    return box;
}

/* White inside the figure frame. The clip is the plot itself, and the
   PDF draws a hairline on the image, so a flush crop puts the axis on
   the border. 40 device pixels is a small even margin at this scale. */
const STILL_PAD = 40;

/* The confidence-interval svg is as tall as its column, and it draws a
   full-width rule under the stack of intervals. Drop that rule and the
   empty band above it, and keep the same white margin the other stills use. */
function trimBottomRule(file) {
    const script = `
from PIL import Image
im = Image.open(${JSON.stringify(file)}).convert("RGB")
w, h = im.size
step = 4

def dark(y):
    n = 0
    for x in range(0, w, step):
        p = im.getpixel((x, y))
        if p[0] < 30 and p[1] < 30 and p[2] < 30:
            n += 1
    return n > (w / step) * 0.75

bar = None
for y in range(h - 1, h // 2, -1):
    if dark(y):
        bar = y
        break
if bar is None:
    print(f"{w}x{h}")
else:
    last = bar
    while last > 0 and dark(last):
        last -= 1
    while last > 0:
        blank = True
        for x in range(0, w, step):
            if im.getpixel((x, last)) != (255, 255, 255):
                blank = False
                break
        if not blank:
            break
        last -= 1
    cropped = im.crop((0, 0, w, last + 1))
    pad = ${STILL_PAD}
    canvas = Image.new("RGB", (w, cropped.height + pad), (255, 255, 255))
    canvas.paste(cropped, (0, 0))
    canvas.save(${JSON.stringify(file)})
    print(f"{canvas.width}x{canvas.height}")
`;
    const result = spawnSync("python3", ["-c", script], { encoding: "utf8" });
    if (result.status !== 0) throw new Error(result.stderr || `Could not trim ${file}`);
    console.log(`${path.basename(file)} trimmed ${result.stdout.trim()}`);
}

function padStill(file) {
    const script = `
from PIL import Image
im = Image.open(${JSON.stringify(file)}).convert("RGB")
pad = ${STILL_PAD}
canvas = Image.new("RGB", (im.width + pad * 2, im.height + pad * 2), (255, 255, 255))
canvas.paste(im, (pad, pad))
canvas.save(${JSON.stringify(file)})
print(f"{canvas.width}x{canvas.height}")
`;
    const result = spawnSync("python3", ["-c", script], { encoding: "utf8" });
    if (result.status !== 0) {
        throw new Error(result.stderr || `Could not pad ${file}`);
    }
    return result.stdout.trim();
}

async function saveClip(cdp, selector, file, pad) {
    const box = await clipOf(cdp, selector);
    const png = await cdp.screenshot({
        x: Math.max(0, box.x),
        y: Math.max(0, box.y),
        width: box.width,
        height: box.height,
        scale: 1,
    });
    await writeFile(file, png);
    const size = pad ? padStill(file) : `${Math.round(box.width)}x${Math.round(box.height)}`;
    console.log(`${path.basename(file)} ${size}`);
}

async function saveBox(cdp, box, file, pad) {
    if (!box || box.width < 20 || box.height < 20) {
        throw new Error(`No box for ${path.basename(file)}`);
    }
    const png = await cdp.screenshot({
        x: Math.max(0, box.x),
        y: Math.max(0, box.y),
        width: box.width,
        height: box.height,
        scale: 1,
    });
    await writeFile(file, png);
    const size = pad ? padStill(file) : `${Math.round(box.width)}x${Math.round(box.height)}`;
    console.log(`${path.basename(file)} ${size}`);
}

/* Several nodes, one crop: a heading that labels the plot, plus the
   plot. The rectangle is their union, in page coordinates. */
async function unionBox(cdp, nodesExpression) {
    const box = await cdp.evaluate(`(() => {
        const nodes = ${nodesExpression};
        if (!nodes || nodes.some((el) => !el)) return null;
        let box = null;
        for (const el of nodes) {
            const r = el.getBoundingClientRect();
            if (r.width < 2 || r.height < 2) return null;
            const b = {
                x: r.x + window.scrollX,
                y: r.y + window.scrollY,
                r: r.right + window.scrollX,
                b: r.bottom + window.scrollY,
            };
            if (!box) box = b;
            else {
                box.x = Math.min(box.x, b.x);
                box.y = Math.min(box.y, b.y);
                box.r = Math.max(box.r, b.r);
                box.b = Math.max(box.b, b.b);
            }
        }
        return { x: box.x, y: box.y, width: box.r - box.x, height: box.b - box.y };
    })()`);
    if (!box || box.width < 20 || box.height < 20) {
        throw new Error("No union box");
    }
    return box;
}

/* A seeded replacement for Math.random, so a recapture of a random
   demonstration lands on the same picture. */
const SEED_RANDOM = `(() => {
    let seed = 20261130;
    Math.random = function () {
        seed |= 0;
        seed = (seed + 0x6D2B79F5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
})()`;

async function captureChapter1(cdp, origin) {
    await mkdir(STILLS, { recursive: true });
    await cdp.send("Emulation.setDeviceMetricsOverride", {
        width: 1100,
        height: 900,
        deviceScaleFactor: 2,
        mobile: false,
    });

    await cdp.navigate(`${origin}/statistics/mean_mode_median_dot_plot.html?teach=1`);
    await sleep(500);
    await cdp.evaluate(`(() => {
        const plot = document.getElementById("plot-container");
        plot.style.height = "240px";
        loadDataset("normal");
    })()`);
    await sleep(250);
    await saveBox(cdp, await cdp.evaluate(`(() => {
        const plot = document.getElementById("plot-container");
        const labels = document.getElementById("x-axis-labels");
        const top = plot.parentElement.getBoundingClientRect();
        const bottom = labels.getBoundingClientRect();
        return {
            x: top.left + window.scrollX,
            y: top.top + window.scrollY,
            width: top.width,
            height: bottom.bottom - top.top,
        };
    })()`), path.join(STILLS, "mean-mode-median.png"), true);
    await cdp.evaluate(`loadDataset("positive")`);
    await sleep(250);
    await saveBox(cdp, await cdp.evaluate(`(() => {
        const plot = document.getElementById("plot-container");
        const labels = document.getElementById("x-axis-labels");
        const top = plot.parentElement.getBoundingClientRect();
        const bottom = labels.getBoundingClientRect();
        return {
            x: top.left + window.scrollX,
            y: top.top + window.scrollY,
            width: top.width,
            height: bottom.bottom - top.top,
        };
    })()`), path.join(STILLS, "mean-mode-median-tail.png"), true);

    await cdp.navigate(`${origin}/statistics/moments_as_averages.html?teach=1`);
    await sleep(700);
    async function setMoments(values) {
        await cdp.evaluate(`(() => {
            const want = ${JSON.stringify(values)};
            const inputs = [...document.querySelectorAll("#sliders-container input")];
            if (inputs.length !== want.length) throw new Error("Expected 5 moment sliders, got " + inputs.length);
            want.forEach((value, index) => {
                inputs[index].value = String(value);
                inputs[index].dispatchEvent(new Event("input", { bubbles: true }));
            });
            document.querySelectorAll("#sliders-container").forEach((el) => {
                const column = el.closest(".lg\\\\:w-1\\\\/3") || el.parentElement.parentElement;
                if (column) column.style.display = "none";
            });
            const chartColumn = document.getElementById("chart").parentElement;
            chartColumn.style.width = "100%";
            document.querySelectorAll("#chart input, .demo-panel input").forEach((el) => {
                el.style.display = "none";
            });
            window.dispatchEvent(new Event("resize"));
        })()`);
        await sleep(200);
    }
    async function momentsBox() {
        return cdp.evaluate(`(() => {
            const chart = document.getElementById("chart");
            const column = chart.parentElement;
            const badges = document.getElementById("kurt-badge");
            const top = chart.getBoundingClientRect();
            const bottom = badges.getBoundingClientRect();
            const left = column.getBoundingClientRect();
            return {
                x: left.left + window.scrollX,
                y: top.top + window.scrollY - 4,
                width: left.width,
                height: bottom.bottom - top.top + 8,
            };
        })()`);
    }
    await setMoments([4, 5, 5, 5, 6]);
    await saveBox(cdp, await momentsBox(), path.join(STILLS, "moments.png"), true);
    await setMoments([4, 5, 5, 5, 10]);
    await saveBox(cdp, await momentsBox(), path.join(STILLS, "moments-extreme.png"), true);

    await cdp.send("Emulation.setDeviceMetricsOverride", {
        width: 1200,
        height: 980,
        deviceScaleFactor: 2,
        mobile: false,
    });
    await cdp.navigate(`${origin}/statistics/kde_plots.html?teach=1`);
    await sleep(900);
    await cdp.evaluate(`(() => {
        ${SEED_RANDOM}
        document.querySelectorAll("header, aside, .kde-stats, .demo-back, footer").forEach((el) => {
            el.style.display = "none";
        });
        const rain = document.querySelector(".kde-swatch-rain");
        if (rain && rain.parentElement) rain.parentElement.style.display = "none";
        const shape = document.getElementById("ctrl-shape");
        shape.value = "bimodal";
        shape.dispatchEvent(new Event("change", { bubbles: true }));
    })()`);
    await sleep(400);
    async function setBandwidth(value) {
        await cdp.evaluate(`(() => {
            const input = document.getElementById("ctrl-kde-bw");
            input.value = "${value}";
            input.dispatchEvent(new Event("input", { bubbles: true }));
        })()`);
        await sleep(1600);
    }
    async function kdeBox() {
        return cdp.evaluate(`(() => {
            const main = document.querySelector("main");
            const r = main.getBoundingClientRect();
            return { x: r.x + window.scrollX, y: r.y + window.scrollY, width: r.width, height: r.height };
        })()`);
    }
    await setBandwidth("0.20");
    const narrowLabel = await cdp.evaluate(`document.getElementById("val-kde-bw").textContent`);
    if (narrowLabel !== "0.20") throw new Error(`Expected bandwidth 0.20, got ${narrowLabel}`);
    await saveBox(cdp, await kdeBox(), path.join(STILLS, "kde.png"), true);
    await setBandwidth("1.80");
    const wideLabel = await cdp.evaluate(`document.getElementById("val-kde-bw").textContent`);
    if (wideLabel !== "1.80") throw new Error(`Expected bandwidth 1.80, got ${wideLabel}`);
    await saveBox(cdp, await kdeBox(), path.join(STILLS, "kde-wide.png"), true);

    await cdp.send("Emulation.setDeviceMetricsOverride", {
        width: 1000,
        height: 900,
        deviceScaleFactor: 2,
        mobile: false,
    });
    await cdp.navigate(`${origin}/statistics/q_q_plot.html?teach=1`);
    await sleep(700);
    await cdp.evaluate(SEED_RANDOM);
    await cdp.evaluate(`updateData("normal")`);
    /* The dots transition for 750ms. A shot during that move looks
       like a short streak instead of a finished Q–Q plot. */
    await sleep(1100);
    await saveClip(cdp, "#chart-div", path.join(STILLS, "qq-plot.png"), true);
    await cdp.evaluate(`updateData("pos-skew")`);
    await sleep(1100);
    const skewState = await cdp.evaluate(`document.getElementById("dynamic-description").textContent`);
    if (!/skew|right/i.test(skewState)) throw new Error(`Expected a right skew, got ${skewState}`);
    await saveClip(cdp, "#chart-div", path.join(STILLS, "qq-plot-skew.png"), true);

    await cdp.send("Emulation.setDeviceMetricsOverride", {
        width: 1280,
        height: 1500,
        deviceScaleFactor: 2,
        mobile: false,
    });
    await cdp.navigate(`${origin}/statistics/limitations_of_summary_statistics.html?teach=1`);
    await sleep(800);
    await cdp.evaluate(`(() => {
        document.querySelectorAll(".demo-topbar, .demo-header, .demo-toolbar, footer").forEach((el) => {
            const card = el.closest("section.demo-card");
            if (card) card.style.display = "none";
            else el.style.display = "none";
        });
        document.getElementById("btnViewPoster").click();
    })()`);
    await sleep(400);
    const posterOn = await cdp.evaluate(`getComputedStyle(document.getElementById("posterWorkspace")).display`);
    if (posterOn === "none") throw new Error("The Datasaurus poster did not open");
    /* Anscombe’s four panels are one comparison, and they stay large
       enough to read on a 6×9 page. The Datasaurus dozen is the same
       fact in thirteen small panels, so it is not a second frame. */
    await cdp.evaluate(`document.getElementById("btnSuiteAnscombe").click()`);
    await sleep(400);
    const anscombe = await cdp.evaluate(`document.getElementById("posterWorkspace").className`);
    if (!/anscombe/.test(anscombe)) throw new Error(`Expected the Anscombe grid, got ${anscombe}`);
    await saveClip(cdp, "#posterWorkspace", path.join(STILLS, "limitations.png"), true);
}

async function click(cdp, selector) {
    const ok = await cdp.evaluate(`(() => {
        const el = document.querySelector(${JSON.stringify(selector)});
        if (!el) return false;
        el.click();
        return true;
    })()`);
    if (!ok) throw new Error(`No element ${selector}`);
}

async function setRange(cdp, selector, value) {
    await cdp.evaluate(`(() => {
        const el = document.querySelector(${JSON.stringify(selector)});
        if (!el) throw new Error(${JSON.stringify("Missing " + selector)});
        el.value = ${JSON.stringify(String(value))};
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
    })()`);
}

async function waitUntil(cdp, expression, label, timeout = 12000) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
        if (await cdp.evaluate(expression)) return;
        await sleep(120);
    }
    throw new Error(`Timed out: ${label}`);
}

/* CSS height transitions and D3 axis transitions keep running after
   the data are in place. A shot during either one is a half-drawn
   chart. This waits until those animations have finished and the
   fonts are ready. It does not change the viewport. */
async function settle(cdp, label) {
    await waitUntil(cdp, `(() => {
        const animations = typeof document.getAnimations === "function" ? document.getAnimations() : [];
        return animations.every((animation) => animation.playState !== "running");
    })()`, `${label} animations`);
    await cdp.evaluate(`document.fonts ? document.fonts.ready.then(() => true) : true`);
    await cdp.evaluate(`new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))`);
}

async function shot(cdp, selector, file) {
    await cdp.evaluate(`(() => {
        const el = document.querySelector(${JSON.stringify(selector)});
        if (!el) return;
        el.style.background = "#ffffff";
        el.style.boxShadow = "none";
    })()`);
    await saveClip(cdp, selector, file, true);
}

/* The sampling charts draw each bar with a CSS height transition, and
   the frequency axis eases in over 300ms. A shot during either one
   leaves the bars hanging above the axis. The page also rebuilds the
   chart on resize, which starts both transitions again, so the resize
   listener is removed before the shot. */
const RESIZE_GUARD = `(() => {
    if (window.__pvDropResize) return;
    const listeners = [];
    const orig = EventTarget.prototype.addEventListener;
    EventTarget.prototype.addEventListener = function (type, fn, options) {
        if (type === "resize" && this === window) listeners.push(fn);
        return orig.call(this, type, fn, options);
    };
    window.__pvDropResize = function () {
        for (const fn of listeners) window.removeEventListener("resize", fn);
        listeners.length = 0;
    };
})()`;

async function pileState(cdp) {
    return cdp.evaluate(`(() => {
        const svg = document.querySelector("#sampling-dist-chart svg");
        if (!svg) return null;
        const bars = [...svg.querySelectorAll("rect.samp-bar")];
        const yTicks = [...svg.querySelectorAll("#samp-y-axis .tick text")].map((node) => node.textContent);
        let mismatch = 0;
        let running = 0;
        for (const bar of bars) {
            const attrH = parseFloat(bar.getAttribute("height")) || 0;
            const rendered = bar.getBoundingClientRect().height;
            if (Math.abs(attrH - rendered) > 1.5) mismatch += 1;
            if (bar.getAnimations().some((anim) => anim.playState === "running")) running += 1;
        }
        return { n: bars.length, yTicks, mismatch, running };
    })()`);
}

async function waitForPile(cdp, label) {
    let previous = "";
    let stable = 0;
    let last = null;
    const start = Date.now();
    while (Date.now() - start < 8000) {
        const state = await pileState(cdp);
        last = state;
        const ticks = state ? JSON.stringify(state.yTicks) : "";
        const ready = state && state.n > 5 && state.mismatch === 0 && state.running === 0 && ticks === previous && state.yTicks.length > 1;
        if (ready) {
            stable += 1;
            if (stable >= 2) return state;
        } else {
            stable = 0;
        }
        previous = ticks;
        await sleep(100);
    }
    throw new Error(`Pile did not settle (${label}): ${JSON.stringify(last)}`);
}

/* Chapters 2–4. One crop per frame, the plot rather than the controls.
   A second file is panel (b) of the same figure. */
async function captureChapters(cdp, origin, slug) {
    await mkdir(STILLS, { recursive: true });
    await cdp.send("Page.addScriptToEvaluateOnNewDocument", { source: SEED_RANDOM });
    await cdp.send("Page.addScriptToEvaluateOnNewDocument", { source: RESIZE_GUARD });
    await cdp.send("Emulation.setDeviceMetricsOverride", {
        width: 1280,
        height: 1100,
        deviceScaleFactor: 2,
        mobile: false,
    });
    const want = (name) => !slug || slug === name;
    const jobs = [];
    const fail = [];

    async function go(url) {
        await cdp.navigate(`${origin}${url}`);
        await sleep(700);
    }

    if (want("hierarchy")) jobs.push(async () => {
        await go("/statistics/stats_conceptual_hierarchy.html?teach=1");
        await click(cdp, "#batch100Btn");
        await waitUntil(cdp, `/Complete/.test(document.getElementById("processStatusText") ? document.getElementById("processStatusText").textContent : "")`, "hierarchy batch");
        await shot(cdp, "#processCanvas", path.join(STILLS, "hierarchy-process.png"));
        await shot(cdp, "#distributionChart", path.join(STILLS, "hierarchy-distribution.png"));
    });

    if (want("normal")) jobs.push(async () => {
        await go("/statistics/building_normal_distribution.html?teach=1");
        await shot(cdp, "#canvas-container", path.join(STILLS, "normal-exponential.png"));
        for (let step = 0; step < 7; step++) {
            await click(cdp, "#btn-next");
            await sleep(200);
        }
        const label = await cdp.evaluate(`document.getElementById("step-indicator").textContent`);
        if (!/Step 8 /.test(label)) throw new Error(`Expected step 8, got ${label}`);
        await shot(cdp, "#canvas-container", path.join(STILLS, "normal-bell.png"));
    });

    if (want("map")) jobs.push(async () => {
        await go("/statistics/probability_distributions_map.html?teach=1");
        await cdp.evaluate(`(() => {
            document.querySelectorAll(".zoom-controls, .map-overlay-bottom, #map-tooltip, .inspector-panel").forEach((el) => {
                el.style.display = "none";
            });
            const map = document.getElementById("map-container");
            map.style.width = "1100px";
            map.style.height = "720px";
            map.style.flex = "none";
        })()`);
        await sleep(400);
        if (await cdp.evaluate(`!!document.getElementById("btn-reset")`)) {
            await click(cdp, "#btn-reset");
            await sleep(300);
        }
        await shot(cdp, "#network-svg", path.join(STILLS, "distributions-map.png"));
    });

    if (want("binomial")) jobs.push(async () => {
        await go("/statistics/binomial_bernoulli.html?teach=1");
        await setRange(cdp, "#slider-n", "10");
        await setRange(cdp, "#slider-p", "0.5");
        await click(cdp, "#btn-run-500");
        await waitUntil(cdp, `document.getElementById("total-trials").textContent.trim() === "500"`, "binomial trials");
        await shot(cdp, "#pmf-svg", path.join(STILLS, "binomial-bernoulli.png"));
    });

    if (want("poisson")) jobs.push(async () => {
        await go("/statistics/poisson_point_process.html?teach=1");
        await click(cdp, "#btn-reset");
        await sleep(200);
        await setRange(cdp, "#slider-bins", "20");
        await click(cdp, "#btn-fast-100");
        await sleep(400);
        await shot(cdp, "#sim-canvas", path.join(STILLS, "poisson-arrivals.png"));
        await shot(cdp, "#pmf-canvas", path.join(STILLS, "poisson-bars.png"));
    });

    if (want("galton")) jobs.push(async () => {
        await go("/statistics/galton_board.html?teach=1");
        await sleep(400);
        const flowing = await cdp.evaluate(`document.getElementById("playPauseText").textContent`);
        if (/Flow/.test(flowing)) await click(cdp, "#btnPlayPause");
        await click(cdp, "#btnReset");
        await setRange(cdp, "#sliderSpeed", "2.5");
        await setRange(cdp, "#sliderDropCount", "100");
        for (let burst = 0; burst < 4; burst++) {
            await click(cdp, "#btnBurst");
            await waitUntil(cdp, `document.getElementById("activeBallsBadge").textContent.trim() === "0 active"`, "galton beads", 20000);
        }
        await sleep(200);
        await shot(cdp, "#galtonCanvas", path.join(STILLS, "galton-board.png"));
    });

    if (want("clt")) jobs.push(async () => {
        await go("/statistics/central_limit_theorem.html?teach=1");
        await cdp.evaluate(`(() => {
            const select = document.getElementById("dist-select");
            select.value = "exponential";
            select.dispatchEvent(new Event("change", { bubbles: true }));
        })()`);
        await setRange(cdp, "#sample-size", "30");
        await setRange(cdp, "#iterations", "400");
        await sleep(200);
        await shot(cdp, "#pop-canvas", path.join(STILLS, "clt-population.png"));
        await click(cdp, "#run-btn");
        await waitUntil(cdp, `document.getElementById("run-btn").textContent.trim() === "Run Simulation" && !document.getElementById("run-btn").disabled`, "clt run", 20000);
        await shot(cdp, "#sample-canvas", path.join(STILLS, "clt-means.png"));
    });

    if (want("horowitz")) jobs.push(async () => {
        await go("/statistics/horowitz_1974_simulation_CLT.html?teach=1");
        await click(cdp, "#btn-draw-all");
        await waitUntil(cdp, `/96 \\/ 96/.test(document.getElementById("stats-counter").textContent)`, "horowitz draws");
        await shot(cdp, "#sampling-dist-chart svg", path.join(STILLS, "horowitz-clt.png"));
    });

    if (want("chisq")) jobs.push(async () => {
        await go("/statistics/chi_square_distribution.html?teach=1");
        async function atK(k, file) {
            await setRange(cdp, "#k-slider", String(k));
            await sleep(250);
            await click(cdp, "#btn-draw-1000");
            await sleep(600);
            await shot(cdp, "#chart-chi svg", file);
        }
        await atK(1, path.join(STILLS, "chi-square-df1.png"));
        await atK(5, path.join(STILLS, "chi-square-df5.png"));
    });

    if (want("chisq-counts")) jobs.push(async () => {
        await go("/statistics/chi_square_distribution.html?teach=1");
        await click(cdp, "#btn-case-counts");
        await sleep(300);
        await click(cdp, "#btn-example-coin");
        await sleep(300);
        await click(cdp, "#btn-draw-1000");
        await sleep(700);
        await shot(cdp, "#chart-chi svg", path.join(STILLS, "chi-square-counts.png"));
    });

    if (want("intervals")) jobs.push(async () => {
        await go("/statistics/target_analogy_confidence_intervals.html?teach=1");
        await cdp.evaluate(`(() => {
            document.querySelector(".multiplier-btn[data-mult='1.96']").click();
            setMode(3);
            generateData();
            updateVisualization();
        })()`);
        await sleep(500);
        /* scrollHeight on this svg runs past the plot into the next rule. */
        await saveBox(cdp, await cdp.evaluate(`(() => {
            const el = document.querySelector("#ci-container svg");
            const r = el.getBoundingClientRect();
            return { x: r.x + window.scrollX, y: r.y + window.scrollY, width: r.width, height: r.height };
        })()`), path.join(STILLS, "confidence-intervals.png"), true);
        trimBottomRule(path.join(STILLS, "confidence-intervals.png"));
    });

    if (want("distance")) jobs.push(async () => {
        await go("/statistics/chi_square_squared_distance.html?teach=1");
        await click(cdp, "#df-btn-2");
        await click(cdp, "#mode-2");
        await sleep(200);
        await click(cdp, "#btn-reset");
        await click(cdp, "#btn-throw-100");
        await sleep(400);
        await shot(cdp, "#board-canvas", path.join(STILLS, "distance-equal.png"));
        await click(cdp, "#mode-1");
        await sleep(200);
        await click(cdp, "#btn-reset");
        await click(cdp, "#btn-throw-100");
        await sleep(400);
        await shot(cdp, "#board-canvas", path.join(STILLS, "distance-unequal.png"));
    });

    if (want("counts")) jobs.push(async () => {
        await go("/statistics/binomial_counts_to_chi_square.html?teach=1");
        await click(cdp, "#btnK2");
        await setRange(cdp, "#sliderN", "40");
        await click(cdp, "#btnRun1000");
        await sleep(700);
        await shot(cdp, "#canvasStage2Bot", path.join(STILLS, "counts-z.png"));
        await shot(cdp, "#canvasStage3", path.join(STILLS, "counts-chi.png"));
    });

    if (want("gof")) jobs.push(async () => {
        await go("/statistics/chi_square_goodness_of_fit.html?teach=1");
        await click(cdp, "#btnBiasPreset");
        await sleep(300);
        await cdp.evaluate(`performBatchSpins(80)`);
        await sleep(400);
        await shot(cdp, "#barChartSvg", path.join(STILLS, "gof-counts.png"));
        await shot(cdp, "#pdfChartSvg", path.join(STILLS, "gof-curve.png"));
    });

    if (want("independence")) jobs.push(async () => {
        await go("/statistics/chi_square_independence_2x2.html?teach=1");
        await cdp.evaluate(`applyPreset("fair_hl")`);
        await sleep(400);
        await click(cdp, "#btnTestGOF");
        await sleep(250);
        await shot(cdp, "#distCanvas", path.join(STILLS, "independence-gof.png"));
        await click(cdp, "#btnTestIND");
        await sleep(250);
        await shot(cdp, "#distCanvas", path.join(STILLS, "independence-ind.png"));
    });

    /* Default presets. Pin a score only after the step curves have
       finished drawing, and do not resize the page between that draw
       and the shot. (a) pins 0.85, where both gaps are non-zero.
       (b) pins 3, the winning two-sample gap. */
    if (want("kolmogorov-smirnov")) jobs.push(async () => {
        await go("/statistics/kolmogorov_smirnov.html?teach=1");
        await waitUntil(cdp, `(() => {
            const svg = document.getElementById("cdf-svg");
            const d = document.getElementById("stat-d");
            return svg && svg.querySelector("path") && d && d.textContent.trim() === "0.350";
        })()`, "kolmogorov one-sample draw");
        await settle(cdp, "kolmogorov one-sample");
        const pinnedOne = await cdp.evaluate(`(() => {
            const title = [...document.querySelectorAll("#cdf-svg title")].find((node) => node.textContent.startsWith("Observation 0.85,"));
            if (!title || !title.parentElement) return "";
            title.parentElement.dispatchEvent(new MouseEvent("click", { bubbles: true }));
            const overlay = document.getElementById("cdf-overlay");
            const dashed = overlay && [...overlay.querySelectorAll("line")].some((line) => line.getAttribute("stroke-dasharray") && line.getAttribute("stroke-dasharray") !== "none");
            const solid = overlay && [...overlay.querySelectorAll("line")].some((line) => line.getAttribute("stroke-dasharray") === "none" && Number(line.getAttribute("stroke-width")) >= 3);
            return dashed && solid ? "pinned" : "";
        })()`);
        if (pinnedOne !== "pinned") throw new Error("One-sample gaps at 0.85 were not drawn");
        await settle(cdp, "kolmogorov one-sample pin");
        await shot(cdp, ".plot", path.join(STILLS, "kolmogorov-smirnov-one.png"));
        await click(cdp, "#btn-mode-two");
        await waitUntil(cdp, `(() => {
            const d = document.getElementById("stat-d");
            const caption = document.getElementById("eq-caption");
            return d && caption && d.textContent.trim() === "0.750" && /After the jump at 3/.test(caption.textContent);
        })()`, "kolmogorov two-sample draw");
        await settle(cdp, "kolmogorov two-sample");
        const pinnedTwo = await cdp.evaluate(`(() => {
            const title = [...document.querySelectorAll("#cdf-svg title")].find((node) => node.textContent.startsWith("Observation 3,"));
            if (!title || !title.parentElement) return "";
            title.parentElement.dispatchEvent(new MouseEvent("click", { bubbles: true }));
            const overlay = document.getElementById("cdf-overlay");
            const dashed = overlay && [...overlay.querySelectorAll("line")].some((line) => line.getAttribute("stroke-dasharray") && line.getAttribute("stroke-dasharray") !== "none");
            const solid = overlay && [...overlay.querySelectorAll("line")].some((line) => line.getAttribute("stroke-dasharray") === "none" && Number(line.getAttribute("stroke-width")) >= 3);
            return dashed && solid ? "pinned" : "";
        })()`);
        if (pinnedTwo !== "pinned") throw new Error("Two-sample gaps at 3 were not drawn");
        await settle(cdp, "kolmogorov two-sample pin");
        await shot(cdp, ".plot", path.join(STILLS, "kolmogorov-smirnov-two.png"));
    });

    /* One finished plot per panel. Wait until the SVG has stopped
       changing, then drop the page's resize listener so the shot
       cannot start another draw. Do not resize between that wait
       and the screenshot. */
    async function still(selector, file, label) {
        await waitUntil(cdp, `(() => {
            const el = document.querySelector(${JSON.stringify(selector)});
            if (!el) return false;
            const box = el.getBoundingClientRect();
            return box.width > 80 && box.height > 80 && el.querySelector("path, rect, circle, line");
        })()`, label, 20000);
        let last = "";
        let stable = 0;
        for (let i = 0; i < 30; i++) {
            const now = await cdp.evaluate(`(() => {
                const el = document.querySelector(${JSON.stringify(selector)});
                if (!el) return "";
                const box = el.getBoundingClientRect();
                return el.innerHTML.length + ":" + Math.round(box.width) + "x" + Math.round(box.height);
            })()`);
            if (now && now === last) stable += 1;
            else stable = 0;
            last = now;
            if (stable >= 4) break;
            await sleep(120);
        }
        await settle(cdp, label);
        await cdp.evaluate(`window.__pvDropResize && window.__pvDropResize()`);
        await settle(cdp, `${label} after resize guard`);
        await shot(cdp, selector, file);
    }

    if (want("null-of-d")) jobs.push(async () => {
        await go("/statistics/null_distribution_of_d.html?teach=1");
        await waitUntil(cdp, `(() => {
            const before = document.getElementById("s1-d-before");
            const now = document.getElementById("s1-d-current");
            const after = document.getElementById("s1-d-after");
            if (!before || !now || !after) return false;
            const text = now.textContent.trim();
            return text !== "—" && text === before.textContent.trim() && text === after.textContent.trim();
        })()`, "null morph D");
        await still("#morph .plot", path.join(STILLS, "null-distribution-of-d-curve.png"), "null morph plot");
        await click(cdp, "#tab-null");
        await waitUntil(cdp, `(() => {
            const svg = document.getElementById("s2-svg");
            const section = document.getElementById("null");
            if (!svg || !section || section.hidden) return false;
            const box = svg.getBoundingClientRect();
            return box.width > 80 && svg.querySelectorAll("rect").length > 4 && svg.querySelector("line");
        })()`, "null histogram", 20000);
        await still("#null .plot", path.join(STILLS, "null-distribution-of-d-hist.png"), "null histogram plot");
    });

    if (want("ks-power")) jobs.push(async () => {
        await go("/statistics/kolmogorov_smirnov_power_and_pitfalls.html?teach=1");
        await click(cdp, "#tab-pin");
        await waitUntil(cdp, `(() => {
            const left = document.getElementById("pin-left-d");
            const right = document.getElementById("pin-right-d");
            const section = document.getElementById("pin");
            if (!left || !right || !section || section.hidden) return false;
            return left.textContent.trim() !== "—" && right.textContent.trim() !== "—";
        })()`, "pin gaps", 20000);
        await still("#pin-left", path.join(STILLS, "kolmogorov-smirnov-power-shift.png"), "center shift");
        await still("#pin-right", path.join(STILLS, "kolmogorov-smirnov-power-tail.png"), "heavy tail");
    });

    if (want("ks-compare")) jobs.push(async () => {
        await go("/statistics/kolmogorov_smirnov_vs_shapiro_wilk_and_chi_square.html?teach=1");
        await waitUntil(cdp, `(() => {
            const w = document.getElementById("val-sw");
            const chi = document.getElementById("val-chi");
            return w && chi && w.textContent.trim() !== "—" && chi.textContent.trim() !== "—";
        })()`, "compare readouts", 20000);
        await still("#svg-qq", path.join(STILLS, "kolmogorov-smirnov-vs-qq.png"), "shapiro qq");
        await still("#svg-chi", path.join(STILLS, "kolmogorov-smirnov-vs-bins.png"), "chi bins");
    });

    if (want("z-t")) jobs.push(async () => {
        await go("/statistics/z_distribution_vs_t_distribution.html?teach=1");
        await setRange(cdp, "#sample-size", "6");
        await sleep(500);
        if (await cdp.evaluate(`!!document.getElementById("run-sim")`)) {
            await click(cdp, "#run-sim");
            await sleep(900);
        }
        await shot(cdp, "#distributionChart", path.join(STILLS, "z-vs-t.png"));
    });

    /* Panel (a) is captured first, from one draw. The pile is captured
       only after that fast run has finished and the chart has stopped
       moving. The fast run replaces the independent samples with a
       "batch completed" line, and a paired draw can repeat a person,
       so the design still is not taken from the fast run. */
    if (want("independent-t")) jobs.push(async () => {
        await go("/statistics/independent_t_test_simulation.html?teach=1");
        await waitUntil(cdp, `!!document.querySelector("#sample1-display") && !!document.querySelector(".katex")`, "independent math");
        await click(cdp, "#btn-draw-one");
        await waitUntil(cdp, `(() => {
            const diff = document.getElementById("current-diff");
            const btn = document.getElementById("btn-draw-one");
            return diff && btn && !btn.disabled && diff.textContent !== "..." && diff.textContent !== "--";
        })()`, "independent sample", 20000);
        await sleep(500);
        const groups = await cdp.evaluate(`document.getElementById("sample1-display").querySelectorAll(".drawn-piece").length + " " + document.getElementById("sample2-display").querySelectorAll(".drawn-piece").length`);
        if (groups !== "25 5") throw new Error(`Expected the opening samples 25 and 5, got ${groups}`);
        await saveBox(cdp, await unionBox(cdp, `[
            document.getElementById("sample1-display").closest(".demo-card").querySelector("h2"),
            document.getElementById("sample1-display").parentElement,
            document.getElementById("sample2-display").parentElement
        ]`), path.join(STILLS, "independent-t-samples.png"), true);
        await click(cdp, "#btn-draw-all");
        await waitUntil(cdp, `/^1000\\s*\\//.test(document.getElementById("stats-counter").textContent)`, "independent pile");
        await waitForPile(cdp, "independent");
        await cdp.evaluate(`window.__pvDropResize()`);
        const pile = await waitForPile(cdp, "independent after resize guard");
        console.log(`independent pile frequency ticks ${pile.yTicks.join(" ")}`);
        await saveBox(cdp, await unionBox(cdp, `[
            document.getElementById("sampling-dist-chart").parentElement.previousElementSibling,
            document.getElementById("sampling-dist-chart").parentElement
        ]`), path.join(STILLS, "independent-t.png"), true);
    });

    if (want("paired-t")) jobs.push(async () => {
        await go("/statistics/paired_t_test_simulation.html?teach=1");
        await waitUntil(cdp, `!!document.querySelector("#sample-display") && !!document.querySelector(".katex")`, "paired math");
        let unique = false;
        for (let attempt = 0; attempt < 8 && !unique; attempt++) {
            await click(cdp, "#btn-draw-one");
            await waitUntil(cdp, `(() => {
                const mean = document.getElementById("current-mean");
                const btn = document.getElementById("btn-draw-one");
                return mean && btn && !btn.disabled && mean.textContent !== "..." && mean.textContent !== "--";
            })()`, "paired sample", 20000);
            await sleep(700);
            unique = await cdp.evaluate(`(() => {
                const ids = [...document.querySelectorAll("#sample-display .pair-card")].map((card) => card.innerText.split("\\n")[0]);
                return ids.length === 10 && new Set(ids).size === 10;
            })()`);
        }
        if (!unique) throw new Error("Paired sample kept repeating a person");
        await saveBox(cdp, await unionBox(cdp, `[
            document.getElementById("sample-display").closest(".demo-card").querySelector("h2"),
            document.getElementById("sample-display").parentElement
        ]`), path.join(STILLS, "paired-t-pairs.png"), true);
        await click(cdp, "#btn-draw-all");
        await waitUntil(cdp, `/^100\\s*\\//.test(document.getElementById("stats-counter").textContent)`, "paired pile");
        await waitForPile(cdp, "paired");
        await cdp.evaluate(`window.__pvDropResize()`);
        const pile = await waitForPile(cdp, "paired after resize guard");
        console.log(`paired pile frequency ticks ${pile.yTicks.join(" ")}`);
        await saveClip(cdp, "#sampling-dist-chart svg", path.join(STILLS, "paired-t.png"), true);
    });

    if (want("power")) jobs.push(async () => {
        await go("/statistics/statistical_power.html?teach=1");
        await sleep(300);
        await shot(cdp, "#chart svg", path.join(STILLS, "statistical-power.png"));
    });

    if (want("power-curve")) jobs.push(async () => {
        await go("/statistics/power_curve.html?teach=1");
        await shot(cdp, "#powerChart", path.join(STILLS, "power-curve.png"));
    });

    if (want("t-anova")) jobs.push(async () => {
        await go("/statistics/t_test_to_anova.html?teach=1");
        await cdp.evaluate(`(() => {
            for (const id of ["t-toggle-between", "t-toggle-within"]) {
                const el = document.getElementById(id);
                if (el && !el.checked) el.click();
            }
        })()`);
        await sleep(300);
        await shot(cdp, "#t-test-viz svg", path.join(STILLS, "t-to-anova.png"));
    });

    if (want("rm-anova")) jobs.push(async () => {
        await go("/statistics/paired_t_to_rm_anova.html?teach=1");
        await cdp.evaluate(`(() => {
            const select = document.getElementById("subject-select");
            select.value = "all";
            select.dispatchEvent(new Event("change", { bubbles: true }));
        })()`);
        await click(cdp, "#preset-zero");
        await sleep(300);
        await shot(cdp, "#main-dot-svg", path.join(STILLS, "rm-anova-zero.png"));
        await click(cdp, "#preset-high");
        await sleep(300);
        await shot(cdp, "#main-dot-svg", path.join(STILLS, "rm-anova-high.png"));
    });

    if (want("partition")) jobs.push(async () => {
        await go("/statistics/partitioning_sum_of_squares_anova.html?teach=1");
        await cdp.evaluate(`setNumFactors(2)`);
        await sleep(400);
        await shot(cdp, "#tree-root", path.join(STILLS, "partitioning-ss.png"));
    });

    if (want("twoway")) jobs.push(async () => {
        await go("/statistics/two_way_anova.html?teach=1");
        async function twoway(preset, file) {
            await click(cdp, `[data-preset='${preset}']`);
            await setRange(cdp, "#n-size", "10");
            await setRange(cdp, "#s-all", "2");
            await click(cdp, "#resample-btn");
            await sleep(400);
            await shot(cdp, "#interaction-plot", file);
        }
        await twoway("mainAB", path.join(STILLS, "twoway-parallel.png"));
        await twoway("crossover", path.join(STILLS, "twoway-cross.png"));
    });

    if (want("mixed")) jobs.push(async () => {
        await go("/statistics/mixed_anova_2x2.html?teach=1");
        await cdp.evaluate(`applyPreset(2)`);
        await sleep(400);
        await shot(cdp, "#traj-svg", path.join(STILLS, "mixed-anova.png"));
    });

    if (want("geometric")) jobs.push(async () => {
        await go("/statistics/geometric_anova_regression.html?teach=1");
        await sleep(600);
        await click(cdp, "[data-model='1']");
        await sleep(400);
        await shot(cdp, "#plot-2d", path.join(STILLS, "geometric-between.png"));
        await click(cdp, "[data-model='3']");
        await sleep(400);
        await shot(cdp, "#plot-2d", path.join(STILLS, "geometric-within.png"));
    });

    if (want("assumptions")) jobs.push(async () => {
        await go("/statistics/anova_assumptions.html?teach=1");
        await sleep(800);
        await shot(cdp, "#canvasDiagnostic", path.join(STILLS, "anova-normal.png"));
        await click(cdp, "#assumptionTabs [data-tab='homoscedasticity']");
        await sleep(700);
        await shot(cdp, "#canvasDiagnostic", path.join(STILLS, "anova-spread.png"));
    });

    if (want("covariance")) jobs.push(async () => {
        await go("/statistics/covariance_and_correlation.html?teach=1");
        await sleep(400);
        await shot(cdp, "#viz", path.join(STILLS, "covariance-correlation.png"));
    });

    if (want("ols")) jobs.push(async () => {
        await go("/statistics/ols_simple_linear_regression.html?teach=1");
        await cdp.evaluate(`(() => {
            const cand = document.getElementById("chkShowCandLine");
            const nil = document.getElementById("chkShowNullLine");
            const ols = document.getElementById("chkShowOLSLine");
            if (cand.checked) cand.click();
            if (nil.checked) nil.click();
            if (!ols.checked) ols.click();
        })()`);
        await click(cdp, "#btnSnapOLS");
        await sleep(400);
        await shot(cdp, "#scatterSvg", path.join(STILLS, "ols-line.png"));
        await shot(cdp, "#lossCanvas", path.join(STILLS, "ols-loss.png"));
    });

    if (want("multiple")) jobs.push(async () => {
        await go("/statistics/multiple_regression_sst_ssm_sse.html?teach=1");
        await sleep(800);
        await cdp.evaluate(`(() => {
            document.querySelectorAll("#story-text, #inspector-card, #top-overlay").forEach((el) => {
                if (el) el.style.display = "none";
            });
        })()`);
        await click(cdp, "#btn-fit-ols");
        await click(cdp, "#cam-iso");
        await sleep(500);
        await cdp.evaluate(`(() => {
            const chrome = document.getElementById("plot-chrome");
            if (chrome) chrome.style.display = "none";
        })()`);
        await sleep(300);
        await shot(cdp, "#viewport-container", path.join(STILLS, "multiple-regression.png"));
    });

    if (want("equivalence")) jobs.push(async () => {
        await go("/statistics/multiple_regression_anova_equivalence.html?teach=1");
        await sleep(1200);
        await cdp.evaluate(`(() => {
            document.querySelectorAll(".hud-legend, #hud-card, .sidebar, header").forEach((el) => {
                el.style.display = "none";
            });
            document.documentElement.classList.add("step-desc-collapsed");
        })()`);
        await cdp.evaluate(`setPage(2); animateUnfoldTo(1);`);
        await sleep(1200);
        await shot(cdp, "#webgl-canvas", path.join(STILLS, "equivalence-binary.png"));
        await cdp.evaluate(`setPage(4); animateUnfoldTo(1);`);
        await sleep(1200);
        await shot(cdp, "#webgl-canvas", path.join(STILLS, "equivalence-dummy.png"));
    });

    if (want("variance")) jobs.push(async () => {
        await go("/statistics/variance_explained.html?teach=1");
        await cdp.evaluate(`(() => {
            for (const id of ["show-mean", "show-residuals", "show-predicted", "show-ss-total", "show-ss-explained"]) {
                const el = document.getElementById(id);
                if (el && !el.checked) el.click();
            }
        })()`);
        await sleep(400);
        await shot(cdp, "#scatterplot svg", path.join(STILLS, "variance-explained.png"));
    });

    if (want("additivity")) jobs.push(async () => {
        await go("/statistics/additivity_of_variance.html?teach=1");
        await setRange(cdp, "#corr-slider", "0.8");
        await sleep(300);
        await click(cdp, "#btn-mode-sum");
        await sleep(250);
        await shot(cdp, "#vis-container svg", path.join(STILLS, "additivity-sum.png"));
        await click(cdp, "#btn-mode-diff");
        await sleep(250);
        await shot(cdp, "#vis-container svg", path.join(STILLS, "additivity-diff.png"));
    });

    /* New book figures only. `chapters fold` does not recapture the
       stills already in the chapters. Each shot waits until CSS and
       SVG animations have finished, then drops the resize listener
       so the screenshot cannot start those transitions again. */
    if (want("fold")) jobs.push(async () => {
        async function stableShot(selector, file, label) {
            await still(selector, file, label);
        }

        async function canvasShot(selector, file, label) {
            await waitUntil(cdp, `(() => {
                const el = document.querySelector(${JSON.stringify(selector)});
                if (!el) return false;
                const box = el.getBoundingClientRect();
                return box.width > 80 && box.height > 80;
            })()`, label, 20000);
            await sleep(800);
            await settle(cdp, label);
            await cdp.evaluate(`window.__pvDropResize && window.__pvDropResize()`);
            await settle(cdp, `${label} after resize guard`);
            await shot(cdp, selector, file);
        }

        await go("/statistics/kapteyn_skew_machine.html?teach=1");
        await waitUntil(cdp, `document.getElementById("machineCanvas") && document.getElementById("statSampleCount")`, "kapteyn canvas");
        if ((await cdp.evaluate(`document.getElementById("playPauseText").textContent`)).trim() === "Pause pour") {
            await click(cdp, "#btnPlayPause");
        }
        await click(cdp, "#btnReset");
        await sleep(400);
        await click(cdp, "#btnDrop5000");
        await waitUntil(cdp, `(() => {
            const n = Number(String(document.getElementById("statSampleCount").textContent).replace(/,/g, ""));
            return n >= 5000;
        })()`, "kapteyn grains", 60000);
        await sleep(1600);
        await canvasShot("#machineCanvas", path.join(STILLS, "kapteyn-wedges.png"), "kapteyn wedges");
        await click(cdp, "#btnModeGalton");
        await sleep(1600);
        await click(cdp, "#btnReset");
        await sleep(400);
        await click(cdp, "#btnDrop5000");
        await waitUntil(cdp, `Number(String(document.getElementById("statSampleCount").textContent).replace(/,/g, "")) >= 5000`, "kapteyn pins grains", 60000);
        await sleep(1600);
        await canvasShot("#machineCanvas", path.join(STILLS, "kapteyn-pins.png"), "kapteyn pins");

        await go("/statistics/shapiro_wilk_qq_regression.html?teach=1");
        await stableShot("#qq-plot", path.join(STILLS, "shapiro-qq-normal.png"), "shapiro normal");
        await click(cdp, "[data-preset='skew']");
        await sleep(400);
        await stableShot("#qq-plot", path.join(STILLS, "shapiro-qq-skew.png"), "shapiro skew");

        await go("/statistics/shapiro_wilk_extensions.html?teach=1");
        await stableShot("#qq-plot", path.join(STILLS, "shapiro-ext-line.png"), "shapiro extension line");
        await click(cdp, "#tab-breaks");
        await sleep(500);
        await stableShot("#qq-plot", path.join(STILLS, "shapiro-ext-bend.png"), "shapiro extension bend");

        await go("/statistics/pmf_pdf_cdf.html?teach=1");
        await stableShot("#plot", path.join(STILLS, "pmf-bars.png"), "pmf bars");
        await click(cdp, "#tab-continuous");
        await sleep(400);
        await stableShot("#plot", path.join(STILLS, "pmf-density.png"), "pmf density");

        await go("/statistics/mann_whitney_u.html?teach=1");
        await stableShot("#plot", path.join(STILLS, "mann-whitney-median.png"), "mann whitney median");
        await click(cdp, "[data-preset='shift']");
        await sleep(400);
        await stableShot("#plot", path.join(STILLS, "mann-whitney-shift.png"), "mann whitney shift");

        await go("/statistics/mann_whitney_u_p_value.html?teach=1");
        await click(cdp, "#btn-all");
        await waitUntil(cdp, `(() => {
            const cap = document.getElementById("deal-caption");
            if (!cap) return false;
            const found = /Deal (\\d+) of (\\d+)/.exec(cap.textContent);
            return found && found[1] === found[2] && Number(found[1]) > 0;
        })()`, "mann whitney deals", 30000);
        await stableShot("#deals-plot", path.join(STILLS, "mann-whitney-exact.png"), "mann whitney exact");
        await click(cdp, "[data-mode='normal']");
        await sleep(500);
        await stableShot("#bridge-plot", path.join(STILLS, "mann-whitney-normal.png"), "mann whitney normal");

        await go("/statistics/levene_test.html?teach=1");
        await setRange(cdp, "#slider-spread", "3");
        await sleep(300);
        await click(cdp, "[data-stage='2']");
        await sleep(400);
        await stableShot("#plot", path.join(STILLS, "levene-distances.png"), "levene distances");
        await stableShot("#fplot", path.join(STILLS, "levene-f.png"), "levene f");

        await go("/statistics/galton_regression_to_the_mean.html?teach=1");
        await stableShot("#scatter-plot", path.join(STILLS, "galton-cloud.png"), "galton cloud");
        await click(cdp, "#tab-spread");
        await sleep(600);
        for (let gen = 0; gen < 5; gen++) {
            await click(cdp, "#next-gen");
            await waitUntil(cdp, `document.getElementById("spread-sentence").textContent.indexOf("Generation ${gen + 2} of") === 0`, "galton generation", 15000);
            await settle(cdp, "galton generation move");
            await sleep(400);
        }
        await stableShot("#spread-plot", path.join(STILLS, "galton-spread.png"), "galton spread");
    });

    if (want("shapiro-skew")) jobs.push(async () => {
        await go("/statistics/shapiro_wilk_qq_regression.html?teach=1");
        await click(cdp, "[data-preset='skew']");
        await sleep(500);
        await still("#qq-plot", path.join(STILLS, "shapiro-qq-skew.png"), "shapiro skew");
    });

    if (want("galton-spread")) jobs.push(async () => {
        await go("/statistics/galton_regression_to_the_mean.html?teach=1");
        await click(cdp, "#tab-spread");
        await sleep(600);
        for (let gen = 0; gen < 5; gen++) {
            await click(cdp, "#next-gen");
            await waitUntil(cdp, `document.getElementById("spread-sentence").textContent.indexOf("Generation ${gen + 2} of") === 0`, "galton generation", 15000);
            await settle(cdp, "galton generation move");
            await sleep(500);
        }
        await still("#spread-plot", path.join(STILLS, "galton-spread.png"), "galton spread later");
    });

    for (const job of jobs) {
        try {
            await job();
        } catch (error) {
            console.error(`FAIL ${error.message}`);
            fail.push(error.message);
        }
    }
    if (fail.length) throw new Error(`${fail.length} capture(s) failed`);
}

async function main() {
    const only = process.argv[2] || "";
    await mkdir(FIG, { recursive: true });
    const http = await serve(ROOT);
    try {
        await withChrome(async (cdp) => {
            if (only === "chapter-1") {
                await captureChapter1(cdp, http.origin);
                return;
            }
            if (only === "chapters") {
                await captureChapters(cdp, http.origin, process.argv[3] || "");
                return;
            }
            throw new Error("Pass chapter-1 or chapters");
        }, ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]);
    } finally {
        await http.close();
    }
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
