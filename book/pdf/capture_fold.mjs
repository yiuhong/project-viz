/*
 * Stills for the eight demonstrations folded in version 0.1.15.
 * One crop is the plot, not the controls, with the same white pad
 * the other book stills use.
 *
 *   node book/pdf/capture_fold.mjs
 */
import { spawnSync } from "node:child_process";
import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { serve, withChrome } from "./chrome.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const STILLS = path.join(ROOT, "book", "stills");
const STILL_PAD = 40;

function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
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
    if (result.status !== 0) throw new Error(result.stderr || `Could not pad ${file}`);
    return result.stdout.trim();
}

async function saveBox(cdp, box, file) {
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
    const size = padStill(file);
    console.log(`${path.basename(file)} ${size}`);
}

async function boxOf(cdp, expression) {
    const box = await cdp.evaluate(`(() => {
        const nodes = ${expression};
        const list = Array.isArray(nodes) ? nodes : [nodes];
        if (!list.length || list.some((el) => !el)) return null;
        let box = null;
        for (const el of list) {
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
    return box;
}

async function click(cdp, selector) {
    const ok = await cdp.evaluate(`(() => {
        const el = document.querySelector(${JSON.stringify(selector)});
        if (!el) return false;
        el.click();
        return true;
    })()`);
    if (!ok) throw new Error(`No control ${selector}`);
    await sleep(450);
}

async function go(cdp, origin, url) {
    await cdp.navigate(`${origin}${url}`);
    await sleep(800);
}

async function shot(cdp, expression, file) {
    const box = await boxOf(cdp, expression);
    await saveBox(cdp, box, path.join(STILLS, file));
}

async function main() {
    await mkdir(STILLS, { recursive: true });
    const http = await serve(ROOT);
    try {
        await withChrome(async (cdp) => {
            await cdp.send("Emulation.setDeviceMetricsOverride", {
                width: 1280,
                height: 1400,
                deviceScaleFactor: 2,
                mobile: false,
            });

            await go(cdp, http.origin, "/statistics/signal_detection_theory.html?teach=1");
            await click(cdp, "#tab-model");
            await sleep(300);
            await shot(cdp, `[document.getElementById("gauss-canvas"), document.querySelector("#panel-model .legend")]`, "sdt-curves.png");
            await click(cdp, "#tab-matrix");
            await shot(cdp, `[document.querySelector("#panel-matrix .matrix")]`, "sdt-matrix.png");

            await go(cdp, http.origin, "/statistics/signal_detection_roc.html?teach=1");
            await sleep(400);
            await shot(cdp, `[document.getElementById("roc-curve")]`, "roc-curve.png");
            await click(cdp, "#tab-optimal");
            await sleep(300);
            await shot(cdp, `[document.getElementById("opt-roc")]`, "roc-payoff.png");

            await go(cdp, http.origin, "/statistics/sdt-as-regression.html?teach=1");
            await sleep(400);
            await shot(cdp, `[document.getElementById("eq-evidence")]`, "sdt-probit-evidence.png");
            await shot(cdp, `[document.getElementById("eq-sigmoid")]`, "sdt-probit-curve.png");

            await go(cdp, http.origin, "/statistics/probit-regression.html?teach=1");
            await sleep(500);
            await shot(cdp, `[document.getElementById("scatter-plot")]`, "probit-line.png");
            await click(cdp, "#tab-prob");
            await sleep(400);
            await shot(cdp, `[document.getElementById("scatter-plot")]`, "probit-curve.png");

            await go(cdp, http.origin, "/statistics/regression-data-to-matrices.html?teach=1");
            await sleep(400);
            await shot(cdp, `[document.getElementById("plot")]`, "matrix-scatter.png");
            await shot(cdp, `[document.getElementById("mateq")]`, "matrix-stack.png");

            await go(cdp, http.origin, "/statistics/matrix-partitioning-variation.html?teach=1");
            await sleep(400);
            await shot(cdp, `[document.getElementById("meter").closest("section")]`, "partition-bar.png");
            await shot(
                cdp,
                `[document.getElementById("matrixHead"), document.getElementById("eqBlock")]`,
                "partition-matrix.png",
            );

            await go(cdp, http.origin, "/statistics/regression-without-raw-data.html?teach=1");
            await sleep(500);
            await shot(cdp, `[document.getElementById("plot")]`, "summaries-line.png");
            await click(cdp, "#viewB");
            await sleep(400);
            await shot(cdp, `[document.getElementById("plot")]`, "summaries-curve.png");

            await go(cdp, http.origin, "/statistics/logistic-regression.html?teach=1");
            await sleep(500);
            await shot(
                cdp,
                `[document.getElementById("shot-title"), document.getElementById("shot-row"), document.getElementById("shot-legend")]`,
                "logistic-shots.png",
            );
            await click(cdp, "#tab-scurve");
            await sleep(300);
            await shot(cdp, `[document.getElementById("plot")]`, "logistic-curve.png");
        }, ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]);
    } finally {
        await http.close();
    }
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
