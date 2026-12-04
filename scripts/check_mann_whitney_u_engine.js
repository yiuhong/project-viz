#!/usr/bin/env node
/*
 * Checks statistics/mann_whitney_u_engine.js.
 *
 * Rank averages, the rank-sum identity, U from ranks and from the
 * pairwise matrix, theta hat, the three presets, and the Divine,
 * Norton, Barón, and Juarez-Colunga toy comparison.
 */
"use strict";

var path = require("path");
var engine = require(path.join(__dirname, "..", "statistics", "mann_whitney_u_engine.js"));

var failures = [];

function check(name, ok, detail) {
    if (!ok) failures.push(name + (detail ? ": " + detail : ""));
}

function close(name, got, expected, tol) {
    var d = Math.abs(got - expected);
    check(name, Number.isFinite(got) && d <= tol, "got " + got + " expected " + expected);
}

function identities(name, fit) {
    close(name + " rank total", fit.rankTotal, fit.rankCheck, 1e-9);
    close(name + " UA ranks", fit.UAFromRanks, fit.UA, 1e-9);
    close(name + " UB ranks", fit.UBFromRanks, fit.UB, 1e-9);
    close(name + " U sum", fit.UA + fit.UB, fit.pairs, 1e-9);
    close(name + " theta", fit.theta, fit.UB / fit.pairs, 1e-12);
    var i;
    var seen = {};
    for (i = 0; i < fit.items.length; i++) {
        var key = String(fit.items[i].value);
        if (!seen[key]) seen[key] = [];
        seen[key].push(fit.items[i].rank);
    }
    Object.keys(seen).forEach(function (key) {
        var ranks = seen[key];
        var first = ranks[0];
        var same = ranks.every(function (r) { return r === first; });
        check(name + " tie rank " + key, same, ranks.join(","));
    });
}

var same = engine.analyze(engine.PRESETS.same.a, engine.PRESETS.same.b);
close("same median A", same.medianA, 5, 0);
close("same median B", same.medianB, 5, 0);
check("same callout", same.medianCallout === true, String(same.medianCallout));
close("same RA", same.RA, 8, 1e-12);
close("same RB", same.RB, 13, 1e-12);
close("same rank check", same.rankCheck, 21, 0);
close("same UA", same.UA, 2, 1e-12);
close("same UB", same.UB, 7, 1e-12);
close("same theta", same.theta, 7 / 9, 1e-12);
var fives = same.items.filter(function (item) { return item.value === 5; });
check("four fives", fives.length === 4, String(fives.length));
check("fives average 3.5", fives.every(function (item) { return item.rank === 3.5; }), fives.map(function (item) { return item.rank; }).join(","));
identities("same", same);

var shift = engine.analyze(engine.PRESETS.shift.a, engine.PRESETS.shift.b);
close("shift median A", shift.medianA, 2.5, 0);
close("shift median B", shift.medianB, 4.5, 0);
check("shift no callout", shift.medianCallout === false, String(shift.medianCallout));
close("shift RA", shift.RA, 12, 1e-12);
close("shift RB", shift.RB, 24, 1e-12);
close("shift UA", shift.UA, 2, 1e-12);
close("shift UB", shift.UB, 14, 1e-12);
close("shift theta", shift.theta, 14 / 16, 1e-12);
identities("shift", shift);

var apart = engine.analyze(engine.PRESETS.apart.a, engine.PRESETS.apart.b);
close("apart UA", apart.UA, 0, 0);
close("apart UB", apart.UB, 9, 0);
close("apart theta", apart.theta, 1, 0);
close("apart median A", apart.medianA, 2, 0);
close("apart median B", apart.medianB, 9, 0);
check("apart no callout", apart.medianCallout === false);
check("apart matrix all wins", apart.matrix.every(function (row) {
    return row.every(function (cell) { return cell === 1; });
}));
identities("apart", apart);

var tied = engine.analyze([4, 4], [4, 4]);
close("tied theta", tied.theta, 0.5, 0);
close("tied ranks", tied.ranksA[0], 2.5, 0);
check("tied medians equal and no callout", tied.mediansEqual && tied.thetaIsHalf && !tied.medianCallout);
identities("tied", tied);

var aWins = engine.analyze([9, 10], [1, 2]);
close("A wins UB", aWins.UB, 0, 0);
close("A wins theta", aWins.theta, 0, 0);
identities("A wins", aWins);

var divine = engine.analyze([1, 1, 1, 2], [1, 2, 3, 3]);
close("divine UB", divine.UB, 13, 1e-12);
close("divine theta", divine.theta, 13 / 16, 1e-12);
identities("divine", divine);

var samples = [
    [[1, 1, 1, 2, 2, 3, 10, 10], [1, 2, 2, 4, 4, 4, 9, 10]],
    [[1, 10], [1, 10]],
    [[2, 2, 2], [8]],
    [[7], [7, 7, 3]]
];
samples.forEach(function (pair, index) {
    identities("sample " + index, engine.analyze(pair[0], pair[1]));
});

close("even median", engine.median([1, 2, 3, 4]), 2.5, 0);
close("odd median", engine.median([1, 5, 5]), 5, 0);

if (failures.length) {
    console.error("Mann–Whitney U engine check failed (" + failures.length + "):");
    failures.forEach(function (line) { console.error("- " + line); });
    process.exit(1);
}

console.log("Mann–Whitney U engine check passed.");
