#!/usr/bin/env node
/*
 * Checks statistics/pmf_pdf_cdf_engine.js.
 *
 * Binomial and die probabilities, CDF endpoints, right-continuity,
 * jump height equal to the PMF, normal and uniform areas, the
 * Uniform(0, 0.5) density of 2, and histogram area 1 as the bin
 * count rises.
 */
"use strict";

var path = require("path");
var engine = require(path.join(__dirname, "..", "statistics", "pmf_pdf_cdf_engine.js"));

var failures = [];

function check(name, ok, detail) {
    if (!ok) failures.push(name + (detail ? ": " + detail : ""));
}

function close(name, got, expected, tol) {
    var d = Math.abs(got - expected);
    check(name, Number.isFinite(got) && d <= tol, "got " + got + " expected " + expected + " tol " + tol);
}

function sum(values) {
    var s = 0;
    var i;
    for (i = 0; i < values.length; i++) s += values[i];
    return s;
}

var k;

/* Fair die. */
var die = engine.dieProbs();
close("die length", die.length, 6, 0);
close("die total", sum(die), 1, 1e-12);
for (k = 1; k <= 6; k++) {
    close("die pmf " + k, engine.diePmf(k), 1 / 6, 1e-12);
    close("die jump " + k, engine.discreteJump(engine.dieCdf, k).height, engine.diePmf(k), 1e-12);
}
close("die cdf below", engine.dieCdf(0.5), 0, 0);
close("die cdf at 1", engine.dieCdf(1), 1 / 6, 1e-12);
close("die cdf just left of 3", engine.dieCdf(3 - 1e-6), 2 / 6, 1e-12);
close("die cdf at 3", engine.dieCdf(3), 3 / 6, 1e-12);
close("die cdf just right of 3", engine.dieCdf(3 + 1e-6), 3 / 6, 1e-12);
close("die cdf at 6", engine.dieCdf(6), 1, 1e-12);
close("die cdf above", engine.dieCdf(9), 1, 0);
close("die non integer", engine.diePmf(2.4), 0, 0);
var dieJump = engine.discreteJump(engine.dieCdf, 4);
close("die before", dieJump.before, 3 / 6, 1e-12);
close("die after", dieJump.after, 4 / 6, 1e-12);

/* Binomial(10, 0.5): P(X = 5) = 252/1024. */
close("binom pmf 5", engine.binomialPmf(10, 0.5, 5), 252 / 1024, 1e-12);
close("binom total fair", sum(engine.binomialProbs(10, 0.5)), 1, 1e-12);
close("binom total p 0.3", sum(engine.binomialProbs(12, 0.3)), 1, 1e-10);
close("binom cdf below", engine.binomialCdf(10, 0.5, -0.2), 0, 0);
close("binom cdf at 0", engine.binomialCdf(10, 0.5, 0), engine.binomialPmf(10, 0.5, 0), 1e-12);
close("binom cdf at n", engine.binomialCdf(10, 0.3, 10), 1, 1e-10);
close("binom cdf above n", engine.binomialCdf(10, 0.3, 12.4), 1, 1e-10);
close("binom non integer pmf", engine.binomialPmf(10, 0.5, 2.2), 0, 0);
for (k = 0; k <= 10; k++) {
    var jump = engine.discreteJump(function (x) {
        return engine.binomialCdf(10, 0.3, x);
    }, k);
    close("binom jump " + k, jump.height, engine.binomialPmf(10, 0.3, k), 1e-10);
    close("binom right cont " + k, engine.binomialCdf(10, 0.3, k + 1e-6), engine.binomialCdf(10, 0.3, k), 1e-10);
    if (k > 0) {
        close(
            "binom left " + k,
            engine.binomialCdf(10, 0.3, k - 1e-6),
            engine.binomialCdf(10, 0.3, k) - engine.binomialPmf(10, 0.3, k),
            1e-10
        );
    }
}
close("binom p 0", engine.binomialPmf(8, 0, 0), 1, 0);
close("binom p 1", engine.binomialPmf(8, 1, 8), 1, 0);

/* Uniform(0, 0.5): density 2, area 1, a point has probability 0. */
close("uniform density", engine.uniformPdf(0, 0.5, 0.25), 2, 0);
close("uniform density outside", engine.uniformPdf(0, 0.5, 0.8), 0, 0);
close("uniform cdf left", engine.uniformCdf(0, 0.5, -1), 0, 0);
close("uniform cdf at a", engine.uniformCdf(0, 0.5, 0), 0, 0);
close("uniform cdf mid", engine.uniformCdf(0, 0.5, 0.25), 0.5, 1e-12);
close("uniform cdf at b", engine.uniformCdf(0, 0.5, 0.5), 1, 0);
close("uniform area", engine.uniformProb(0, 0.5, 0, 0.5), 1, 1e-12);
close("uniform point", engine.uniformProb(0, 0.5, 0.2, 0.2), 0, 0);
close("uniform slice", engine.uniformProb(0, 0.5, 0.1, 0.3), 0.4, 1e-12);
var uniHist = engine.densityHistogram(function (x) {
    return engine.uniformCdf(0, 0.5, x);
}, 0, 0.5, 10);
close("uniform hist area", uniHist.area, 1, 1e-12);
for (k = 0; k < uniHist.heights.length; k++) {
    close("uniform hist height " + k, uniHist.heights[k], 2, 1e-9);
}

/* Normal(0, 1). */
var phi0 = 1 / Math.sqrt(2 * Math.PI);
close("normal peak", engine.normalPdf(0, 1, 0), phi0, 1e-12);
close("normal cdf center", engine.normalCdf(0, 1, 0), 0.5, 1e-8);
close("normal cdf 1", engine.normalCdf(0, 1, 1), 0.8413447460685429, 2e-7);
close("normal cdf -1", engine.normalCdf(0, 1, -1), 1 - 0.8413447460685429, 2e-7);
close("normal cdf 1.96", engine.normalCdf(0, 1, 1.96), 0.9750021048517795, 2e-6);
close("normal one sigma", engine.normalProb(0, 1, -1, 1), 0.682689492137, 2e-6);
close("normal tails", engine.normalProb(2, 1.5, 2 - 12, 2 + 12), 1, 1e-8);
close("normal point", engine.normalProb(0, 1, 0.3, 0.3), 0, 1e-12);
/* A narrow normal can exceed density 1. sigma 0.25 peaks near 1.5958. */
check("normal tall", engine.normalPdf(0, 0.25, 0) > 1, String(engine.normalPdf(0, 0.25, 0)));

/* Bridge: standard normal on [-4, 4]. Area stays 1. Bar probability shrinks. Height approaches f. */
var coarse = engine.bridgeHistogram(6);
var fine = engine.bridgeHistogram(120);
close("bridge coarse area", coarse.area, 1, 1e-9);
close("bridge fine area", fine.area, 1, 1e-9);
close("bridge bins", fine.bins, 120, 0);
var coarseMid = coarse.probs[Math.floor(coarse.bins / 2)];
var fineMid = 0;
var fineHeight = 0;
var fineCenter = 0;
for (k = 0; k < fine.bins; k++) {
    var mid = (fine.edges[k] + fine.edges[k + 1]) / 2;
    if (Math.abs(mid) < Math.abs(fineCenter) || k === 0) {
        fineCenter = mid;
        fineMid = fine.probs[k];
        fineHeight = fine.heights[k];
    }
}
check("bridge prob shrinks", fineMid < coarseMid, "fine " + fineMid + " coarse " + coarseMid);
close("bridge height near density", fineHeight, engine.normalPdf(0, 1, fineCenter), 0.01);
check("bridge coarse is blocky", coarse.width > fine.width * 10, coarse.width + " vs " + fine.width);

/* Samples. */
var rng = engine.createRng(20261204);
var counts = engine.sampleCounts(engine.dieProbs(), 50, rng);
close("sample total", sum(counts), 50, 0);
var many = engine.sampleCounts(engine.dieProbs(), 20000, engine.createRng(7));
for (k = 0; k < 6; k++) {
    close("sample share " + k, many[k] / 20000, 1 / 6, 0.02);
}
var u0 = engine.createRng(3)();
check("rng range", u0 >= 0 && u0 < 1, String(u0));

if (failures.length) {
    console.error(failures.join("\n"));
    process.exit(1);
}
console.log("pmf/pdf/cdf engine: ok");
