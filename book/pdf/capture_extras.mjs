/*
 * Capture the extra book figures: later pages the chapter text already
 * walks through, cropped to the demonstration rather than the site chrome.
 *
 *   node book/pdf/capture_extras.mjs
 *
 * Writes the PNGs named in extra-figures.json. The PDF build reads those
 * files; it does not recapture them.
 */
import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { serve, withChrome } from "./chrome.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const FIG = path.join(ROOT, "book", "pdf", "figures");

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

async function saveClip(cdp, selector, file) {
    const box = await clipOf(cdp, selector);
    const png = await cdp.screenshot({
        x: Math.max(0, box.x),
        y: Math.max(0, box.y),
        width: box.width,
        height: box.height,
        scale: 1,
    });
    await writeFile(file, png);
    console.log(`${path.basename(file)} ${Math.round(box.width)}×${Math.round(box.height)}`);
}

async function main() {
    await mkdir(FIG, { recursive: true });
    const http = await serve(ROOT);
    try {
        await withChrome(async (cdp) => {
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
        }, ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]);
    } finally {
        await http.close();
    }
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
