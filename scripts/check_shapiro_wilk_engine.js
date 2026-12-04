#!/usr/bin/env node
/*
 * Checks statistics/shapiro_wilk_engine.js against SciPy 1.18.1
 * (Royston AS R94, the same algorithm as R’s shapiro.test) and against
 * the Shapiro–Francia p-value formula on Blom scores.
 *
 * Shapiro & Wilk (1965) publish W = 0.79 for the n = 11 weights and
 * W = 0.9430 for the n = 10 totals. Those use the original coefficients.
 * AS R94 is the approximation this page ships, so the oracle here is
 * SciPy’s AS R94 value, which sits within 0.001 of the published figures.
 */
"use strict";

var path = require("path");
var engine = require(path.join(__dirname, "..", "statistics", "shapiro_wilk_engine.js"));

var failures = [];

function check(name, ok, detail) {
    if (!ok) failures.push(name + (detail ? ": " + detail : ""));
}

function close(name, got, expected, tol) {
    var d = Math.abs(got - expected);
    check(name, d <= tol, "got " + got + " expected " + expected + " tol " + tol);
}

/* SciPy 1.18.1 stats.shapiro */
var sw = {
    ex1: { x: [148, 154, 158, 160, 161, 162, 166, 170, 182, 195, 236], W: 0.7888146948, p: 6.7038140565e-3 },
    ex2: { x: [303, 338, 406, 457, 461, 469, 474, 489, 515, 583], W: 0.9426754640, p: 5.8314986839e-1 },
    n3: { x: [1, 2, 3], W: 1, p: 1 },
    n3b: { x: [1, 2, 10], W: 0.8321917808, p: 1.9391752148e-1 },
    n4: { x: [1, 2, 3, 4], W: 0.9929120068, p: 9.7187705762e-1 },
    n5: { x: [2.1, 2.4, 2.8, 3.3, 5.5], W: 0.8395616556, p: 1.6371387758e-1 },
    n6: { x: [1, 1, 2, 3, 5, 8], W: 0.8739057120, p: 2.4222218608e-1 },
    n11: { x: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], W: 0.9683912805, p: 8.6984232878e-1 },
    n12: { x: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], W: 0.9668963633, p: 8.7573144337e-1 },
    n20: { x: null, W: 0.9603751831, p: 5.5137174304e-1 },
    n50: { x: null, W: 0.9015656396, p: 5.4143856676e-4 }
};

var i;
var n20 = [];
for (i = 0; i < 20; i++) n20.push(-1 + (2 * i) / 19);
sw.n20.x = n20;
var n50 = [];
for (i = 0; i < 50; i++) n50.push(Math.exp(-1 + (2.2 * i) / 49));
sw.n50.x = n50;

Object.keys(sw).forEach(function (name) {
    var row = sw[name];
    var fit = engine.analyze(row.x, "exact");
    close(name + " W", fit.exactStat, row.W, 5e-6);
    close(name + " p", fit.exactP, row.p, 5e-5);
});

/* 1965 published figures, as a closeness check rather than a digit match. */
var published = engine.analyze(sw.ex1.x, "exact");
check("1965 ex1 within 0.002 of 0.79", Math.abs(published.exactStat - 0.79) < 0.002, String(published.exactStat));
published = engine.analyze(sw.ex2.x, "exact");
check("1965 ex2 within 0.001 of 0.9430", Math.abs(published.exactStat - 0.9430) < 0.001, String(published.exactStat));

/* Shapiro–Francia on Blom scores. W′ from the squared correlation;
   p from the Royston (1993) constants, evaluated with SciPy’s normal tail. */
var sf = {
    ex2: { x: sw.ex2.x, W: 0.9357905604, p: 4.5022212033e-1 },
    ex1: { x: sw.ex1.x, W: 0.7713819396, p: 7.3476400146e-3 },
    n20: { x: n20, W: 0.9771833530, p: 8.1953386962e-1 },
    n50: { x: n50, W: 0.9109799679, p: 1.8635416799e-3 }
};
Object.keys(sf).forEach(function (name) {
    var row = sf[name];
    var fit = engine.analyze(row.x, "ols");
    close("W' " + name, fit.olsStat, row.W, 5e-6);
    close("W' p " + name, fit.olsP, row.p, 5e-5);
});

function weightNorm(a) {
    var s = 0;
    var sum = 0;
    var i;
    for (i = 0; i < a.length; i++) {
        s += a[i] * a[i];
        sum += a[i];
    }
    return { ss: s, sum: sum };
}

[3, 4, 5, 6, 10, 11, 12, 20, 50].forEach(function (n) {
    var a = engine.shapiroWeights(n);
    var norm = weightNorm(a);
    close("||a|| n=" + n, norm.ss, 1, 1e-10);
    close("sum a n=" + n, norm.sum, 0, 1e-10);
    check("antisymmetry n=" + n, a.every(function (ai, i) {
        return Math.abs(ai + a[n - 1 - i]) < 1e-10;
    }));
});

/* For n = 10 to 50 each end |a_i| is larger than the ordinary weight,
   and no other weight is larger. The center of an odd sample is zero either way. */
var nCheck;
for (nCheck = 10; nCheck <= 50; nCheck++) {
    var mCheck = engine.blomScores(nCheck);
    var olsSSCheck = weightNorm(mCheck).ss;
    var aCheck = engine.shapiroWeights(nCheck);
    var olsTailCheck = Math.abs(mCheck[nCheck - 1]) / Math.sqrt(olsSSCheck);
    check("end weight larger n=" + nCheck, Math.abs(aCheck[nCheck - 1]) > olsTailCheck);
    var iCheck;
    var othersNotLarger = true;
    for (iCheck = 1; iCheck < nCheck - 1; iCheck++) {
        var olsCheck = Math.abs(mCheck[iCheck]) / Math.sqrt(olsSSCheck);
        if (Math.abs(aCheck[iCheck]) > olsCheck + 1e-12) othersNotLarger = false;
    }
    check("other weights not larger n=" + nCheck, othersNotLarger);
}

/* Location and scale leave both ratios put, and scale both sums of squares. */
var base = [1.2, -0.4, 0.8, 2.2, -1.1, 0.3, 1.7, -0.2, 0.5, 3.1];
var baseFit = engine.analyze(base, "exact");
[[0, 1], [-4, 1], [10, 0.25], [2, 3], [-1, 8]].forEach(function (pair) {
    var mu = pair[0];
    var sigma = pair[1];
    var y = base.map(function (v) { return mu + sigma * v; });
    var fit = engine.analyze(y, "ols");
    close("W invariant μ=" + mu + " σ=" + sigma, fit.exactStat, baseFit.exactStat, 1e-12);
    close("W' invariant μ=" + mu + " σ=" + sigma, fit.olsStat, baseFit.olsStat, 1e-12);
    close("SS scale μ=" + mu + " σ=" + sigma, fit.ssTot, sigma * sigma * baseFit.ssTot, 1e-8 * baseFit.ssTot);
    close("SS_reg scale", fit.ssReg, sigma * sigma * engine.analyze(base, "ols").ssReg, 1e-8);
    check("partition", Math.abs(fit.ssReg + fit.ssRes - fit.ssTot) < 1e-9);
});

/* Pulling the largest score off the line grows the residual and drops both ratios. */
var pulled = base.slice();
pulled[pulled.length - 1] = pulled[pulled.length - 1] + 8;
var pulledFit = engine.analyze(pulled, "exact");
check("drag drops W", pulledFit.exactStat < baseFit.exactStat - 0.01, String(pulledFit.exactStat));
check("drag drops W'", pulledFit.olsStat < baseFit.olsStat - 0.01, String(pulledFit.olsStat));
check("drag grows SS_res", pulledFit.ssRes > baseFit.ssRes, String(pulledFit.ssRes));
check("drag drops p", pulledFit.exactP < baseFit.exactP, String(pulledFit.exactP));

if (failures.length) {
    console.error(failures.join("\n"));
    process.exit(1);
}
console.log("shapiro-wilk engine: " + (Object.keys(sw).length + Object.keys(sf).length) + " reference rows, weights, invariance, and a dragged point");
