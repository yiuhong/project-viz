/*
 * Capture the extra book figures: later pages the chapter text already
 * walks through, cropped to the demonstration rather than the site chrome.
 *
 *   node book/pdf/capture_extras.mjs
 *
 * Writes the PNGs named in extra-figures.json. The PDF build reads those
 * files; it does not recapture them.
 *
 * Chapter 1 sequences are the other half of the same capture. Those
 * PNGs land in book/stills/ and are referenced from chapter-1.html, so
 * Book view and the PDF show the same frames. Pass "chapter-1" to
 * refresh only those, or "later" to refresh only the JSON figures.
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
            await cdp.send("Emulation.setDeviceMetricsOverride", {
                width: 1440,
                height: 1100,
                deviceScaleFactor: 2,
                mobile: false,
            });

            await cdp.navigate(`${http.origin}/statistics/building_normal_distribution.html?teach=1`);
            await sleep(600);
            await saveClip(cdp, ".norm-plot", path.join(FIG, "normal-exponential.png"));
            for (let step = 0; step < 3; step++) {
                await cdp.evaluate(`document.getElementById("btn-next").click()`);
                await sleep(350);
            }
            const stepLabel = await cdp.evaluate(`document.getElementById("step-indicator").textContent`);
            if (!/Step 4 /.test(stepLabel)) throw new Error(`Expected step 4, got ${stepLabel}`);
            await saveClip(cdp, ".norm-plot", path.join(FIG, "normal-bell.png"));

            await cdp.navigate(`${http.origin}/statistics/anova_assumptions.html?teach=1`);
            await sleep(1200);
            await cdp.evaluate(`(() => {
                document.querySelectorAll("header, footer, .demo-topbar").forEach((el) => {
                    el.style.display = "none";
                });
                document.body.style.height = "auto";
                document.body.style.overflow = "visible";
                document.querySelectorAll("main, #lab-grid, #plot-column").forEach((el) => {
                    el.style.height = "auto";
                    el.style.maxHeight = "none";
                    el.style.overflow = "visible";
                });
                const pager = document.getElementById("bottomPageIndicator");
                if (pager && pager.parentElement) pager.parentElement.style.display = "none";
            })()`);
            await cdp.evaluate(`document.getElementById("btnNextPage").click()`);
            await sleep(1800);
            const assumption2 = await cdp.evaluate(`document.getElementById("pageHeaderTitle").textContent`);
            if (!/Homogeneity|spread|Variance/i.test(assumption2)) {
                throw new Error(`Expected the spread page, got ${assumption2}`);
            }
            await saveClip(cdp, "#plot-column", path.join(FIG, "anova-similar-spread.png"));
            await cdp.evaluate(`document.getElementById("btnNextPage").click()`);
            await sleep(1800);
            const assumption3 = await cdp.evaluate(`document.getElementById("pageHeaderTitle").textContent`);
            if (!/Independence/i.test(assumption3)) {
                throw new Error(`Expected the independence page, got ${assumption3}`);
            }
            await saveClip(cdp, "#plot-column", path.join(FIG, "anova-independence.png"));

            await cdp.navigate(`${http.origin}/statistics/multiple_regression_anova_equivalence.html?teach=1`);
            await sleep(2000);
            await cdp.evaluate(`(() => {
                document.documentElement.classList.add("step-desc-collapsed");
                const side = document.querySelector(".sidebar");
                const header = document.querySelector("header");
                if (side) side.style.display = "none";
                if (header) header.style.display = "none";
                window.dispatchEvent(new Event("resize"));
            })()`);
            await sleep(400);
            await cdp.evaluate(`document.getElementById("step-2").click()`);
            await sleep(1600);
            await saveClip(cdp, ".workspace", path.join(FIG, "regression-binary.png"));
            await cdp.evaluate(`document.getElementById("step-4").click()`);
            await sleep(1600);
            const stage = await cdp.evaluate(`document.getElementById("hud-stage").textContent`);
            if (!/Stage 4/.test(stage)) throw new Error(`Expected stage 4, got ${stage}`);
            await saveClip(cdp, ".workspace", path.join(FIG, "regression-dummy.png"));
            if (only !== "later") await captureChapter1(cdp, http.origin);
        }, ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]);
    } finally {
        await http.close();
    }
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
