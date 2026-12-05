#!/usr/bin/env node
/*
 * Checks statistics/mann_whitney_u_p_value_engine.js.
 *
 * Preset deals, U_obs, and one- and two-tailed exact fractions.
 * No-tie mean and standard deviation. The recurrence sums to
 * C(N, n1) and matches a direct count of the deals.
 *
 * Tie-adjusted standard deviation, computed by hand.
 * Take n1 = 2, n2 = 2, and scores 1, 2, 2, 3. One tied value,
 * t = 2. N = 4.
 *   (N^3 - N) / 12 = 60 / 12 = 5
 *   (t^3 - t) / 12 = 6 / 12 = 1/2
 *   (n1 n2) / (N (N - 1)) = 4 / 12 = 1/3
 *   variance = (1/3) * (5 - 1/2) = 3/2
 *   sigma = sqrt(3/2)
 * The six deals, and U for the first pair of scores, are
 *   {1,2} vs {2,3} → 0.5
 *   {1,2} vs {2,3} → 0.5
 *   {1,3} vs {2,2} → 2
 *   {2,2} vs {1,3} → 2
 *   {2,3} vs {1,2} → 3.5
 *   {2,3} vs {1,2} → 3.5
 * Mean 2. Second moment 5.5. Variance 5.5 - 4 = 1.5.
 *
 * A second hand check is the tied preset 1, 5, 5, 5, 5, 9.
 * One tied value, t = 4. N = 6. n1 = n2 = 3.
 *   (N^3 - N) / 12 = 17.5
 *   (t^3 - t) / 12 = 5
 *   (n1 n2) / (N (N - 1)) = 9 / 30 = 0.3
 *   variance = 0.3 * 12.5 = 3.75
 * The 20 deals are six with U = 2, eight with U = 4.5, and six
 * with U = 7. That sample variance is also 3.75.
 */
"use strict";

var path = require("path");
var engine = require(path.join(__dirname, "..", "statistics", "mann_whitney_u_p_value_engine.js"));

var failures = [];

function check(name, ok, detail) {
    if (!ok) failures.push(name + (detail ? ": " + detail : ""));
}

function close(name, got, expected, tol) {
    var d = Math.abs(got - expected);
    check(name, Number.isFinite(got) && d <= tol, "got " + got + " expected " + expected);
}

function presetReport(name, fit) {
    var tails = engine.tailCounts(fit.counts, fit.halfA, fit.pairs);
    var one = tails;
    var two = tails;
    return { fit: fit, one: one, two: two, name: name };
}

var tied = presetReport("tied", engine.preparePreset(engine.PRESETS.tied.a, engine.PRESETS.tied.b));
check("tied deals", tied.fit.totalDeals === 20, String(tied.fit.totalDeals));
check("tied binomial", engine.binomial(6, 3) === 20, String(engine.binomial(6, 3)));
close("tied UA", tied.fit.uA, 2, 0);
close("tied UB", tied.fit.uB, 7, 0);
close("tied Uobs", tied.fit.uObs, 2, 0);
close("tied theta", tied.fit.theta, 7 / 9, 1e-12);
close("tied deal UA", tied.fit.deals[0].uA, 2, 0);
close("tied deal UB", tied.fit.deals[0].uB, 7, 0);
close("tied deal Uobs", tied.fit.deals[0].uObs, 2, 0);
close("tied deal theta", tied.fit.deals[0].theta, 7 / 9, 1e-12);
check("tied labels", tied.fit.cards.map(function (card) { return card.label; }).join(",") === "1,5a,5b,5c,5d,9", tied.fit.cards.map(function (card) { return card.label; }).join(","));
check("tied midranks", tied.fit.ranks.join(",") === "1,3.5,3.5,3.5,3.5,6", tied.fit.ranks.join(","));
close("theta of observed U", engine.thetaOf(tied.fit.uA, tied.fit.pairs), 7 / 9, 1e-12);
close("theta of zero", engine.thetaOf(0, 16), 1, 0);
close("theta of all pairs", engine.thetaOf(16, 16), 0, 0);
check("tied one count", tied.one.one === 6, String(tied.one.one));
check("tied two count", tied.two.two === 12, String(tied.two.two));
close("tied one p", tied.one.pOne, 6 / 20, 0);
close("tied two p", tied.two.pTwo, 12 / 20, 0);
check("tied no double count", tied.two.two === 12 && tied.two.total === 20, String(tied.two.two));

var splitRanks = engine.midranks([1, 2, 3, 4, 5, 6, 7, 8]);
var split = presetReport("split", engine.preparePreset(engine.PRESETS.split.a, engine.PRESETS.split.b));
check("split deals", split.fit.totalDeals === 70, String(split.fit.totalDeals));
check("split binomial", engine.binomial(8, 4) === 70, String(engine.binomial(8, 4)));
close("split UA", split.fit.uA, 0, 0);
close("split UB", split.fit.uB, 16, 0);
close("split Uobs", split.fit.uObs, 0, 0);
close("split theta", split.fit.theta, 1, 0);
close("split deal UA", split.fit.deals[0].uA, 0, 0);
close("split deal UB", split.fit.deals[0].uB, 16, 0);
close("split deal Uobs", split.fit.deals[0].uObs, 0, 0);
close("split deal theta", split.fit.deals[0].theta, 1, 0);
check("split preset midranks", split.fit.ranks.join(",") === "1,2,3,4,5,6,7,8", split.fit.ranks.join(","));
check("split list midranks", splitRanks.join(",") === "1,2,3,4,5,6,7,8", splitRanks.join(","));

function valuesFor(fit, indices) {
    return indices.map(function (index) { return fit.cards[index].value; });
}

function otherIndices(fit, indices) {
    var mark = {};
    indices.forEach(function (index) { mark[index] = true; });
    var out = [];
    var i;
    for (i = 0; i < fit.cards.length; i++) if (!mark[i]) out.push(i);
    return out;
}

function checkMatrix(name, fit, deal) {
    var matrix = engine.winMatrix(valuesFor(fit, deal.indices), valuesFor(fit, otherIndices(fit, deal.indices)));
    var sum = 0;
    matrix.cells.forEach(function (row) {
        row.forEach(function (cell) { sum += cell; });
    });
    close(name + " matrix UB", sum, deal.uB, 1e-12);
    close(name + " matrix field", matrix.uB, deal.uB, 1e-12);
}

checkMatrix("tied observed", tied.fit, tied.fit.deals[0]);
checkMatrix("split observed", split.fit, split.fit.deals[0]);
tied.fit.deals.forEach(function (deal, index) {
    if (index % 5 === 0) checkMatrix("tied " + index, tied.fit, deal);
});
split.fit.deals.forEach(function (deal, index) {
    if (index % 10 === 0) checkMatrix("split " + index, split.fit, deal);
});

tied.fit.deals.forEach(function (deal, index) {
    close("tied deal sum " + index, deal.uA + deal.uB, tied.fit.pairs, 1e-12);
    close("tied deal rate " + index, deal.theta, deal.uB / tied.fit.pairs, 1e-12);
});
check("split one count", split.one.one === 1, String(split.one.one));
check("split two count", split.two.two === 2, String(split.two.two));
close("split one p", split.one.pOne, 1 / 70, 0);
close("split two p", split.two.pTwo, 2 / 70, 0);
var high = engine.tailCounts(split.fit.counts, 32, 16);
check("high one count", high.one === 1, String(high.one));
check("high two count", high.two === 2, String(high.two));

close("mu 4,4", engine.mu(4, 4), 8, 0);
close("mu 3,3", engine.mu(3, 3), 4.5, 0);
close("sigma 4,4", engine.sigmaNoTie(4, 4), Math.sqrt(12), 1e-12);
close("sigma 3,3", engine.sigmaNoTie(3, 3), Math.sqrt(5.25), 1e-12);
close("variance identity", engine.varianceNoTie(5, 8), engine.varianceTies(5, 8, []), 1e-12);
close("variance singleton", engine.varianceTies(5, 8, [1, 1, 1]), engine.varianceNoTie(5, 8), 1e-12);

var sizes = [[1, 1], [3, 3], [4, 4], [8, 8], [3, 15], [15, 15]];
sizes.forEach(function (pair) {
    var n1 = pair[0];
    var n2 = pair[1];
    var dist = engine.nullCounts(n1, n2);
    var bin = engine.binomial(n1 + n2, n1);
    check("sum " + n1 + "," + n2, dist.total === bin, dist.total + " vs " + bin);
    var mass = 0;
    var u;
    for (u = 0; u < dist.counts.length; u++) mass += dist.counts[u];
    check("mass " + n1 + "," + n2, mass === bin, String(mass));
});

var small = engine.nullCounts(3, 3);
check("table U=0", small.counts[0] === 1, String(small.counts[0]));
var cum = 0;
var expectCum = [1, 2, 4, 7, 10];
expectCum.forEach(function (expected, u) {
    cum += small.counts[u];
    check("table cum " + u, cum === expected, String(cum));
});

[ [2, 2], [3, 4], [5, 3] ].forEach(function (pair) {
    var n1 = pair[0];
    var n2 = pair[1];
    var scores = engine.pooledScores(n1 + n2, 0);
    var listed = engine.enumerateHalves(scores, n1);
    var dist = engine.nullCounts(n1, n2);
    check("enum total " + n1 + "," + n2, listed.total === dist.total, listed.total + " vs " + dist.total);
    var u;
    for (u = 0; u <= n1 * n2; u++) {
        var got = listed.counts[String(u * 2)] || 0;
        check("enum U=" + u + " " + n1 + "," + n2, got === dist.counts[u], got + " vs " + dist.counts[u]);
    }
});

close("hand sigma", engine.sigmaTies(2, 2, [2]), Math.sqrt(1.5), 1e-12);
var handScores = [1, 2, 2, 3];
check("pooled t=2", engine.pooledScores(4, 2).join(",") === handScores.join(","), engine.pooledScores(4, 2).join(","));
var hand = engine.enumerateHalves(handScores, 2);
check("hand deals", hand.total === 6, String(hand.total));
var handMean = 0;
var handSecond = 0;
Object.keys(hand.counts).forEach(function (key) {
    var u = Number(key) / 2;
    var c = hand.counts[key];
    handMean += u * c;
    handSecond += u * u * c;
});
handMean /= hand.total;
handSecond /= hand.total;
close("hand mean", handMean, 2, 1e-12);
close("hand variance", handSecond - handMean * handMean, 1.5, 1e-12);

var presetScores = [1, 5, 5, 5, 5, 9];
close("preset tie sigma", engine.sigmaTies(3, 3, [4]), Math.sqrt(3.75), 1e-12);
var presetListed = engine.enumerateHalves(presetScores, 3);
check("preset tie sizes", engine.tieSizesOf(presetScores).join(",") === "4", engine.tieSizesOf(presetScores).join(","));
var pMean = 0;
var pSecond = 0;
Object.keys(presetListed.counts).forEach(function (key) {
    var u = Number(key) / 2;
    var c = presetListed.counts[key];
    pMean += u * c;
    pSecond += u * u * c;
});
pMean /= presetListed.total;
pSecond /= presetListed.total;
close("preset tie mean", pMean, 4.5, 1e-12);
close("preset tie variance", pSecond - pMean * pMean, 3.75, 1e-12);
check("preset tie six twos", presetListed.counts["4"] === 6, String(presetListed.counts["4"]));
check("preset tie eight centres", presetListed.counts["9"] === 8, String(presetListed.counts["9"]));
check("preset tie six sevens", presetListed.counts["14"] === 6, String(presetListed.counts["14"]));

var centre = engine.tailCounts(integerHalf(small), 9, 9);
check("centre two is certain", centre.two === 20 && centre.pTwo === 1, String(centre.two));
var low = engine.tailCounts(integerHalf(small), 0, 9);
check("low two tails", low.two === 2, String(low.two));
check("low one tail", low.one === 1, String(low.one));

function integerHalf(dist) {
    var arr = new Array(dist.pairs * 2 + 1);
    var h;
    for (h = 0; h < arr.length; h++) arr[h] = 0;
    var u;
    for (u = 0; u < dist.counts.length; u++) arr[u * 2] = dist.counts[u];
    return arr;
}

var bridged = engine.bridge(4, 4, 0, 0);
check("bridge source", bridged.exactSource === "recurrence", bridged.exactSource);
check("bridge two", bridged.tails.two === 2 && bridged.tails.total === 70, bridged.tails.two + "/" + bridged.tails.total);
close("bridge sigma", bridged.sigma, Math.sqrt(12), 1e-12);
check("bridge normal below exact", bridged.normal.pTwo < bridged.tails.pTwo, String(bridged.normal.pTwo));

var tiedBridge = engine.bridge(3, 3, 2, 4);
check("tied bridge enumerated", tiedBridge.exactSource === "enumeration", tiedBridge.exactSource);
close("tied bridge sigma", tiedBridge.sigma, Math.sqrt(3.75), 1e-12);
check("tied bridge not recurrence bars", tiedBridge.exact.counts[0] === 0, String(tiedBridge.exact.counts[0]));
check("tied bridge mass at 2", tiedBridge.exact.counts[4] === 6, String(tiedBridge.exact.counts[4]));

var collapsed = engine.bridge(3, 3, 4.5, 6);
check("all tied sigma", collapsed.sigma === 0, String(collapsed.sigma));
check("all tied no normal", collapsed.normal === null, String(collapsed.normal));
check("all tied one value", collapsed.exact.counts[9] === 20, String(collapsed.exact.counts[9]));

var counted = engine.bridge(9, 9, 0, 2);
check("9,9 ties enumerated", counted.exactSource === "enumeration" && counted.exact.total === engine.binomial(18, 9), counted.exactSource);
var wide = engine.bridge(10, 9, 0, 2);
check("10,9 ties not enumerated", wide.exactSource === "too-many-deals" && wide.exact === null, wide.exactSource);
var wider = engine.bridge(15, 15, 0, 4);
check("15,15 ties not enumerated", wider.exactSource === "too-many-deals" && wider.exact === null, wider.exactSource);
check("wide still has sigma", wide.sigma > 0 && wide.sigma < engine.sigmaNoTie(10, 9), String(wide.sigma));
check("wider still has sigma", wider.sigma > 0 && wider.sigma < engine.sigmaNoTie(15, 15), String(wider.sigma));

close("cdf centre", engine.normalCdf(0), 0.5, 1e-7);
close("cdf 1.96", engine.normalCdf(1.959963984540054), 0.975, 1e-5);
close("tail two at 0", engine.normalTail(0, true), 1, 1e-12);
close("tail one at 0", engine.normalTail(0, false), 0.5, 1e-12);

if (failures.length) {
    console.error("Mann–Whitney U p-value engine check failed (" + failures.length + "):");
    failures.forEach(function (line) { console.error("- " + line); });
    process.exit(1);
}

console.log("Mann–Whitney U p-value engine check passed.");
