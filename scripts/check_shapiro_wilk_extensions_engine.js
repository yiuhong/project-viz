#!/usr/bin/env node
/*
 * Checks statistics/shapiro_wilk_extensions_engine.js against SciPy 1.18.1.
 *
 * Inverse quantiles, the regularized gamma and beta building blocks,
 * W′ = R² of ordinary least squares, location-scale invariance of that
 * ratio, and a drop when the reference shape or family does not match.
 */
"use strict";

var path = require("path");
var engine = require(path.join(__dirname, "..", "statistics", "shapiro_wilk_extensions_engine.js"));
var sibling = require(path.join(__dirname, "..", "statistics", "shapiro_wilk_engine.js"));

var failures = [];

function check(name, ok, detail) {
    if (!ok) failures.push(name + (detail ? ": " + detail : ""));
}

function close(name, got, expected, tol) {
    var scale = Math.max(1, Math.abs(expected));
    var d = Math.abs(got - expected);
    check(name, d <= tol * scale, "got " + got + " expected " + expected + " tol " + tol);
}

var ps = [0.01, 0.1, 0.5, 0.9, 0.99];
var norm = [-2.32634787404, -1.28155156554, 0, 1.28155156554, 2.32634787404];
var exp = [0.0100503358535, 0.105360515658, 0.69314718056, 2.30258509299, 4.60517018599];
var unif = [-0.49, -0.4, 0, 0.4, 0.49];
var logistic = [-4.59511985013, -2.19722457734, 0, 2.19722457734, 4.59511985013];
var gumbel = [-1.52717962581, -0.834032445248, 0.366512920582, 2.25036732731, 4.60014922678];
var gamma05 = [7.85439289549e-05, 0.00789538704672, 0.22746821156, 1.35277172705, 3.31744830051];
var gamma2 = [0.148554740253, 0.53181160839, 1.67834699002, 3.88972016987, 6.63835206799];
var gamma10 = [4.13019916627, 6.22130460523, 9.66871461471, 14.2059902922, 18.7831173933];
var t1 = [-31.8205159538, -3.07768353718, 0, 3.07768353718, 31.8205159538];
var t5 = [-3.36492999891, -1.47588404882, 0, 1.47588404882, 3.36492999891];
var t30 = [-2.4572615424, -1.31041502539, 0, 1.31041502539, 2.4572615424];

ps.forEach(function (p, i) {
    close("normal " + p, engine.normInv(p), norm[i], 1e-8);
    close("normal matches sibling " + p, engine.normInv(p), sibling.normInv(p), 0);
    close("exponential " + p, engine.exponentialQuantile(p), exp[i], 1e-9);
    close("uniform " + p, engine.uniformQuantile(p), unif[i], 1e-12);
    close("logistic " + p, engine.logisticQuantile(p), logistic[i], 1e-9);
    close("gumbel " + p, engine.gumbelQuantile(p), gumbel[i], 1e-9);
    close("gamma 0.5 " + p, engine.gammaQuantile(p, 0.5), gamma05[i], 1e-8);
    close("gamma 2 " + p, engine.gammaQuantile(p, 2), gamma2[i], 1e-8);
    close("gamma 10 " + p, engine.gammaQuantile(p, 10), gamma10[i], 1e-8);
    close("t 1 " + p, engine.tQuantile(p, 1), t1[i], 1e-8);
    close("t 5 " + p, engine.tQuantile(p, 5), t5[i], 1e-8);
    close("t 30 " + p, engine.tQuantile(p, 30), t30[i], 1e-8);
    check("exponential support " + p, engine.exponentialQuantile(p) >= 0);
    check("gamma support " + p, engine.gammaQuantile(p, 0.5) > 0);
});

close("log gamma 0.5", engine.logGamma(0.5), 0.572364942925, 1e-12);
close("log gamma 4.5", engine.logGamma(4.5), 2.45373657084, 1e-12);
close("normal density", engine.standardDensity("normal", 1.2), 0.194186054983, 1e-12);
close("gamma density", engine.standardDensity("gamma", 1.5, 3), 0.251021430167, 1e-10);
close("t density", engine.standardDensity("t", -0.5, 4), 0.32226186856, 1e-10);
close("gumbel density", engine.standardDensity("gumbel", -0.2), 0.360089467289, 1e-12);
close("logistic density", engine.standardDensity("logistic", 0.8), 0.21390969652, 1e-12);

var n10 = 10;
var blom10 = [
    0.0609756097561, 0.158536585366, 0.256097560976, 0.353658536585, 0.451219512195,
    0.548780487805, 0.646341463415, 0.743902439024, 0.841463414634, 0.939024390244
];
var scoresN = engine.referenceScores("normal", n10);
var scoresG = engine.referenceScores("gamma", n10, 2);
var mNorm10 = [
    -1.5466352714, -1.00049054562, -0.655423505234, -0.375461770236, -0.122580843889,
    0.122580843889, 0.375461770236, 0.655423505234, 1.00049054562, 1.5466352714
];
blom10.forEach(function (p, i) {
    close("Blom p " + (i + 1), scoresN.p[i], p, 1e-12);
    close("Blom normal m " + (i + 1), scoresN.m[i], mNorm10[i], 1e-8);
});
close("gamma score n=10", scoresG.m[3], 1.24523955541, 1e-8);

/* Fixed positive sample. R² from SciPy/NumPy least squares on the same scores. */
var sample = [0.2, 0.5, 0.9, 1.1, 1.4, 1.8, 2.2, 3.0, 4.5, 7.0];
var fitExp = engine.fitQQ(sample, engine.referenceScores("exponential", n10).m, scoresN.p);
var fitNorm = engine.fitQQ(sample, scoresN.m, scoresN.p);
close("W' exponential reference", fitExp.r2, 0.992364941801, 1e-8);
close("W' normal reference", fitNorm.r2, 0.850763783349, 1e-6);
close("exponential slope", fitExp.slope, 2.43522348655, 1e-8);
close("exponential intercept", fitExp.intercept, -0.0301642438265, 1e-6);
close("SS_reg", fitExp.ssReg, 39.2222319597, 1e-8);
close("SS_total", fitExp.ssTot, 39.524, 1e-12);
check("family mismatch drops W'", fitExp.r2 > fitNorm.r2 + 0.1, fitNorm.r2 + " vs " + fitExp.r2);
check("partition", Math.abs(fitExp.ssReg + fitExp.ssRes - fitExp.ssTot) < 1e-9);

[[0, 1], [-4, 1], [2, 3], [-1, 0.25], [1.5, 2]].forEach(function (pair) {
    var moved = engine.applyLocationScale(sample, pair[0], pair[1]);
    var fit = engine.fitQQ(moved, engine.referenceScores("exponential", n10).m);
    close("W' invariant μ=" + pair[0] + " σ=" + pair[1], fit.r2, fitExp.r2, 1e-10);
    close("SS scale μ=" + pair[0] + " σ=" + pair[1], fit.ssTot, pair[1] * pair[1] * fitExp.ssTot, 1e-8);
    check("shifted exponential support μ=" + pair[0], moved.every(function (v) { return v >= pair[0] - 1e-12; }));
});

/* A straight location-scale line has W′ = 1, slope σ, intercept μ. */
var mLog = engine.referenceScores("logistic", 15).m;
var line = engine.applyLocationScale(mLog, 1.5, 0.8);
var lineFit = engine.fitQQ(line, mLog);
close("exact line W'", lineFit.r2, 1, 1e-12);
close("exact line slope", lineFit.slope, 0.8, 1e-9);
close("exact line intercept", lineFit.intercept, 1.5, 1e-9);
var stretched = engine.applyLocationScale(line, -2, 4);
close("exact line invariant", engine.fitQQ(stretched, mLog).r2, 1, 1e-12);

/* Pointwise SE at ±1.96, normal scores, slope 1.2. SciPy density and Blom p, n = 10. */
var scaledM = scoresN.m.map(function (v) { return 1.2 * v; });
var band = engine.fitQQ(scaledM, scoresN.m, scoresN.p, function (m) {
    return engine.standardDensity("normal", m);
});
close("band slope", band.slope, 1.2, 1e-9);
close("SE first", band.se[0], 0.752699120614, 1e-5);
close("SE middle", band.se[4], 0.476899991781, 1e-5);
check("band uses 1.96", Math.abs((band.hi[0] - band.fitted[0]) / band.se[0] - 1.96) < 1e-12);

/* Gamma(0.5) sample from fixed uniforms. Wrong shape lowers W′. SciPy built the sample. */
var gammaSample = [
    0.000707191650406, 0.00956402696992, 0.0258883581973, 0.0595558162364,
    0.109371083347, 0.169852111299, 0.260987990237, 0.385350952432,
    0.634378487789, 0.941471646715, 1.437186698, 2.35464612344
];
var gMatch = engine.fitQQ(gammaSample, engine.referenceScores("gamma", 12, 0.5).m);
var gWrong = engine.fitQQ(gammaSample, engine.referenceScores("gamma", 12, 8).m);
close("gamma match W'", gMatch.r2, 0.997766822014, 1e-6);
close("gamma wrong shape W'", gWrong.r2, 0.851755708557, 1e-5);
check("shape mismatch drops W'", gMatch.r2 > gWrong.r2 + 0.1, String(gWrong.r2));
check("gamma sample positive", gammaSample.every(function (v) { return v > 0; }));

/* Log-normal is a scale change in μ and a shape change in σ, until the log. */
var z = [-1.88079360815, -1.22652812004, -0.915365087843, -0.612812991017, -0.358458793251, -0.150969215497, 0.0752698620998, 0.305480788099, 0.643345405393, 0.954165253146, 1.34075503369, 1.88079360815];
var mZ = engine.referenceScores("normal", z.length).m;
var logs = engine.applyLocationScale(z, 0.4, 1.1);
var raw = logs.map(function (v) { return Math.exp(v); });
var rawMu = z.map(function (v) { return Math.exp(1.7 + 1.1 * v); });
close("log-scale W'", engine.fitQQ(logs, mZ).r2, 0.998896004941, 1e-6);
close("raw log-normal W'", engine.fitQQ(raw, mZ).r2, 0.737907531568, 1e-6);
check("log transform raises W'", engine.fitQQ(logs, mZ).r2 > engine.fitQQ(raw, mZ).r2 + 0.2);
close("log-normal μ is a scale", engine.fitQQ(rawMu, mZ).r2, engine.fitQQ(raw, mZ).r2, 1e-10);
check("log-normal values positive", raw.every(function (v) { return v > 0; }) && rawMu.every(function (v) { return v > 0; }));

if (failures.length) {
    console.error(failures.join("\n"));
    process.exit(1);
}
console.log("shapiro-wilk extensions: quantiles, W', invariance, family mismatch, shape mismatch, log transform");
