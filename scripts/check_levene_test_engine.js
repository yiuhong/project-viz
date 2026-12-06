#!/usr/bin/env node
/*
 * Checks statistics/levene_test_engine.js.
 *
 * Centers, Z, sums of squares, degrees of freedom, F, and the
 * upper-tail p-value; mean-invariance of every center; the squared
 * and 10% trimmed variants; and the four presets' qualitative results.
 */
"use strict";

var path = require("path");
var engine = require(path.join(__dirname, "..", "statistics", "levene_test_engine.js"));

var failures = [];

function check(name, ok, detail) {
    if (!ok) failures.push(name + (detail ? ": " + detail : ""));
}

function close(name, got, expected, tol) {
    var d = Math.abs(got - expected);
    check(name, Number.isFinite(got) && d <= tol, "got " + got + " expected " + expected + " tol " + tol);
}

var hand = [[1, 2, 3], [1, 2, 6]];
var handMean = engine.levene(hand, { center: "mean", squared: false });
close("hand F", handMean.anova.F, 4, 1e-12);
close("hand ss between", handMean.anova.ssBetween, 8 / 3, 1e-12);
close("hand ss within", handMean.anova.ssWithin, 8 / 3, 1e-12);
close("hand ss total", handMean.anova.ssTotal, handMean.anova.ssBetween + handMean.anova.ssWithin, 1e-12);
close("hand df1", handMean.anova.df1, 1, 0);
close("hand df2", handMean.anova.df2, 4, 0);
close("hand p", handMean.anova.p, 0.11611652351681578, 1e-10);
close("hand centers", handMean.centers[0], 2, 0);
close("hand centers b", handMean.centers[1], 3, 0);

var signed = engine.levene(hand, { center: "mean" }).signed;
close("signed F is 0", signed.F, 0, 1e-10);
close("signed ss between", signed.ssBetween, 0, 1e-10);

var skewed = [[1, 2, 3, 4, 20], [1, 2, 3, 4, 5]];
var signedMed = engine.levene(skewed, { center: "median" }).signed;
check("signed median F is not 0", signedMed.F > 0.01, String(signedMed.F));

close("median even", engine.median([1, 2, 3, 4]), 2.5, 0);
close("median odd", engine.median([1, 2, 9]), 2, 0);
var trim10 = engine.trimmedMean([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 0.1);
close("trim 10% of 1..10", trim10.center, 5.5, 1e-12);
close("trim g", trim10.g, 1, 0);
check("trim sets aside the ends", trim10.aside[0] && trim10.aside[9] && !trim10.aside[4], trim10.aside.join(","));
var trim5 = engine.trimmedMean([1, 2, 3, 4, 5], 0.1);
close("trim n=5 is the mean", trim5.center, 3, 0);
close("trim n=5 sets none aside", trim5.g, 0, 0);
close("trim n=100 count", engine.trimmedMean(new Array(100).fill(0).map(function (_, i) { return i + 1; }), 0.1).g, 10, 0);

var shifted = engine.shiftGroup(hand, 1, 5);
["mean", "median", "trimmed"].forEach(function (kind) {
    [false, true].forEach(function (squared) {
        var before = engine.levene(hand, { center: kind, squared: squared });
        var after = engine.levene(shifted, { center: kind, squared: squared });
        close("shift F " + kind + (squared ? " sq" : ""), after.anova.F, before.anova.F, 1e-9);
        close("shift Z0 " + kind + (squared ? " sq" : ""), after.z[0][0], before.z[0][0], 1e-9);
    });
});

var squaredHand = engine.levene(hand, { center: "mean", squared: true });
check("squared F differs", Math.abs(squaredHand.anova.F - handMean.anova.F) > 0.05, String(squaredHand.anova.F));
check("squared Z is a square", Math.abs(squaredHand.z[0][0] - 1) < 1e-12, String(squaredHand.z[0][0]));
close("squared still finite", Number.isFinite(squaredHand.anova.p) ? 1 : 0, 1, 0);

close("F crit 1,10", engine.fCritical(1, 10, 0.05), 4.964602744, 1e-6);
close("F crit 2,10", engine.fCritical(2, 10, 0.05), 4.102821015, 1e-6);
close("F crit 5,20", engine.fCritical(5, 20, 0.05), 2.710889837, 1e-6);
close("p at critical", engine.fPValue(engine.fCritical(2, 60, 0.05), 2, 60), 0.05, 1e-8);
check("pdf positive", engine.fPdf(1, 2, 10) > 0, String(engine.fPdf(1, 2, 10)));
close("pdf at 0", engine.fPdf(0, 2, 10), 0, 0);
close("p of 0", engine.fPValue(0, 2, 10), 1, 0);
close("p of infinity", engine.fPValue(Infinity, 2, 10), 0, 0);

function visible(sample) {
    return engine.sliceGroups(sample.points, sample.n);
}

var equal = engine.presetSample("equal");
var equalGroups = visible(equal);
var equalCmp = engine.compare(equalGroups, false);
check("equal mean p", equalCmp.mean.anova.p > 0.05, String(equalCmp.mean.anova.p));
check("equal median p", equalCmp.median.anova.p > 0.05, String(equalCmp.median.anova.p));
check("equal trimmed p", equalCmp.trimmed.anova.p > 0.05, String(equalCmp.trimmed.anova.p));
check("equal not disagree", equalCmp.disagree === false, String(equalCmp.disagree));
close("equal var ratio", engine.variance(equalGroups[2]) / engine.variance(equalGroups[0]), 1, 1e-9);
check("equal means differ", engine.mean(equalGroups[2]) > engine.mean(equalGroups[0]) + 2, engine.mean(equalGroups[0]) + " " + engine.mean(equalGroups[2]));
var equalShifted = engine.shiftGroup(equalGroups, 2, 4);
var equalShiftCmp = engine.compare(equalShifted, false);
close("equal shift leaves F", equalShiftCmp.mean.anova.F, equalCmp.mean.anova.F, 1e-9);

var hetero = visible(engine.presetSample("hetero"));
var heteroCmp = engine.compare(hetero, false);
check("hetero mean p", heteroCmp.mean.anova.p < 0.05, String(heteroCmp.mean.anova.p));
check("hetero median p", heteroCmp.median.anova.p < 0.05, String(heteroCmp.median.anova.p));
var hz = heteroCmp.mean.anova.means;
check("hetero Z bars separate", hz[2] > hz[0] + 0.5 && hz[2] > hz[1] + 0.5, hz.join(","));
close("hetero sd ratio", Math.sqrt(engine.variance(hetero[2]) / engine.variance(hetero[0])), 3, 1e-9);

var outlier = visible(engine.presetSample("outlier"));
var outlierCmp = engine.compare(outlier, false);
check("outlier mean p", outlierCmp.mean.anova.p < 0.05, String(outlierCmp.mean.anova.p));
check("outlier median p", outlierCmp.median.anova.p > 0.05, String(outlierCmp.median.anova.p));
check("outlier disagree", outlierCmp.disagree === true, String(outlierCmp.disagree));
var aside = outlierCmp.trimmed.aside[0];
var gTrim = outlierCmp.trimmed.trimCount;
close("outlier trim g", gTrim, 2, 0);
check("outlier extremes set aside", aside[0] && aside[1], aside.join(","));
var outlierSq = engine.levene(outlier, { center: "mean", squared: true });
check("outlier squared differs", Math.abs(outlierSq.anova.F - outlierCmp.mean.anova.F) > 0.05, String(outlierSq.anova.F));
check("outlier mean pulled", engine.mean(outlier[0]) > engine.median(outlier[0]) + 0.5, engine.mean(outlier[0]) + " vs " + engine.median(outlier[0]));

var large = visible(engine.presetSample("large"));
var largeCmp = engine.compare(large, false);
close("large n", large[0].length, 100, 0);
close("large var ratio", engine.variance(large[2]) / engine.variance(large[0]), 1.44, 1e-9);
check("large mean p", largeCmp.mean.anova.p < 0.05, String(largeCmp.mean.anova.p));
var lz = largeCmp.mean.anova.means;
check("large Z bar highest", lz[2] > lz[0] && lz[2] > lz[1], lz.join(","));

var rng = engine.createRng(20261204);
var once = engine.h0Once("normal", 3, 12, rng);
["mean", "median", "trimmed"].forEach(function (kind) {
    var p = once[kind].anova.p;
    check("h0 p " + kind, p >= 0 && p <= 1, String(p));
});
var reps = 80;
var rejects = { mean: 0, median: 0, trimmed: 0 };
var r;
var draw;
for (r = 0; r < reps; r++) {
    draw = engine.h0Once("normal", 3, 16, engine.createRng(1000 + r));
    if (draw.mean.anova.p <= 0.05) rejects.mean += 1;
    if (draw.median.anova.p <= 0.05) rejects.median += 1;
    if (draw.trimmed.anova.p <= 0.05) rejects.trimmed += 1;
}
check("normal type I mean band", rejects.mean / reps < 0.2, String(rejects.mean));
check("normal type I median band", rejects.median / reps < 0.2, String(rejects.median));
check("lognormal runs", engine.h0Once("lognormal", 2, 10, engine.createRng(3)).mean.anova.p >= 0, "p");
check("t3 runs", engine.h0Once("t3", 2, 10, engine.createRng(9)).trimmed.anova.p >= 0, "p");
var t3Finite = 0;
var t3Max = 0;
var t3NonfiniteP = 0;
var t3MeanHits = 0;
var rngT = engine.createRng(17);
for (r = 0; r < 200; r++) {
    draw = engine.drawUnit("t3", rngT);
    if (Number.isFinite(draw)) t3Finite += 1;
    if (Math.abs(draw) > t3Max) t3Max = Math.abs(draw);
}
check("t3 draws are finite", t3Finite === 200, String(t3Finite));
check("t3 draws have a heavy tail", t3Max > 8, String(t3Max));
rngT = engine.createRng(17);
for (r = 0; r < 200; r++) {
    draw = engine.h0Once("t3", 3, 24, rngT);
    if (!Number.isFinite(draw.mean.anova.p) || !Number.isFinite(draw.median.anova.p) || !Number.isFinite(draw.trimmed.anova.p)) t3NonfiniteP += 1;
    if (draw.mean.anova.p <= 0.05) t3MeanHits += 1;
}
check("t3 p values are finite", t3NonfiniteP === 0, String(t3NonfiniteP));
check("t3 mean rejects some equal-variance samples", t3MeanHits >= 1, String(t3MeanHits));

if (failures.length) {
    console.error(failures.join("\n"));
    process.exit(1);
}
console.log("levene engine: ok");
