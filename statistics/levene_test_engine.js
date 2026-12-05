/*
 * Levene's test: one-way ANOVA on distances from a group center.
 *
 * Z_ij is the absolute deviation from the group mean, the median, or a
 * 10% trimmed mean, or the square of that deviation. W is the ordinary
 * one-way F on those Z values: MS_between / MS_within, with df1 = k-1
 * and df2 = N-k. The upper-tail p-value is the regularized incomplete
 * beta, the same identity as elsewhere in the library.
 *
 * Gastwirth, Gel, and Miao (2009) describe Levene's test as the usual
 * ANOVA F on the absolute deviations. The squared form is the comparison
 * they say Levene considered before proposing the absolute deviation.
 * It is not the standard statistic.
 */
(function (root, factory) {
    var api = factory();
    if (typeof module === "object" && module.exports) {
        module.exports = api;
    } else {
        root.LeveneTest = api;
    }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
    "use strict";

    var POOL = 100;
    var ALPHA = 0.05;
    var TRIM = 0.1;
    var LANCZOS = [
        0.99999999999980993,
        676.5203681218851,
        -1259.1392167224028,
        771.32342877765313,
        -176.61502916214059,
        12.507343278686905,
        -0.13857109526572012,
        9.9843695780195716e-6,
        1.5056327351493116e-7
    ];

    function createRng(seed) {
        var s = (seed == null ? 1 : seed) >>> 0;
        if (s === 0) s = 1;
        return function () {
            s |= 0;
            s = (s + 0x6D2B79F5) | 0;
            var t = Math.imul(s ^ (s >>> 15), 1 | s);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    function gaussian(rng) {
        var u1 = rng();
        var u2 = rng();
        if (u1 < 1e-12) u1 = 1e-12;
        return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    }

    function drawUnit(dist, rng) {
        var z;
        var g;
        var v;
        var i;
        if (dist === "lognormal") return Math.exp(0.5 * gaussian(rng));
        /* Student-t on 3 df: one normal, divided by the root of an
           independent chi-square on 3 df. Each chi-square term is the
           square of a single normal. A product of two different normals
           is not that square, and it makes the root fail. */
        if (dist === "t3") {
            z = gaussian(rng);
            v = 0;
            for (i = 0; i < 3; i++) {
                g = gaussian(rng);
                v += g * g;
            }
            return z / Math.sqrt(v / 3);
        }
        return gaussian(rng);
    }

    function sum(xs) {
        var s = 0;
        var i;
        for (i = 0; i < xs.length; i++) s += xs[i];
        return s;
    }

    function mean(xs) {
        if (!xs.length) return NaN;
        return sum(xs) / xs.length;
    }

    function variance(xs) {
        var n = xs.length;
        if (n < 2) return NaN;
        var m = mean(xs);
        var s = 0;
        var i;
        var d;
        for (i = 0; i < n; i++) {
            d = xs[i] - m;
            s += d * d;
        }
        return s / (n - 1);
    }

    function orderIndexes(xs) {
        var idx = [];
        var i;
        for (i = 0; i < xs.length; i++) idx.push(i);
        idx.sort(function (a, b) {
            if (xs[a] < xs[b]) return -1;
            if (xs[a] > xs[b]) return 1;
            return a - b;
        });
        return idx;
    }

    function median(xs) {
        var n = xs.length;
        if (!n) return NaN;
        var idx = orderIndexes(xs);
        var mid = Math.floor(n / 2);
        if (n % 2) return xs[idx[mid]];
        return 0.5 * (xs[idx[mid - 1]] + xs[idx[mid]]);
    }

    /*
     * Drop the lowest and highest floor(proportion * n) scores, then
     * average the rest. Ties keep the earlier index. g = 0 leaves the
     * ordinary mean, which is what a 10% trim does for n < 10.
     */
    function trimmedMean(xs, proportion) {
        var n = xs.length;
        var p = proportion == null ? TRIM : proportion;
        var g = Math.floor(p * n);
        if (2 * g >= n) g = 0;
        var idx = orderIndexes(xs);
        var aside = [];
        var i;
        for (i = 0; i < n; i++) aside.push(false);
        for (i = 0; i < g; i++) {
            aside[idx[i]] = true;
            aside[idx[n - 1 - i]] = true;
        }
        var total = 0;
        var count = 0;
        for (i = g; i < n - g; i++) {
            total += xs[idx[i]];
            count += 1;
        }
        return {
            center: count ? total / count : mean(xs),
            g: g,
            aside: aside
        };
    }

    function centerOf(xs, kind) {
        if (kind === "median") {
            return { center: median(xs), g: 0, aside: xs.map(function () { return false; }) };
        }
        if (kind === "trimmed") return trimmedMean(xs, TRIM);
        return { center: mean(xs), g: 0, aside: xs.map(function () { return false; }) };
    }

    function distances(xs, center, squared) {
        var out = [];
        var i;
        var d;
        for (i = 0; i < xs.length; i++) {
            d = xs[i] - center;
            out.push(squared ? d * d : Math.abs(d));
        }
        return out;
    }

    function oneWay(groups) {
        var k = groups.length;
        var means = [];
        var counts = [];
        var N = 0;
        var grandSum = 0;
        var i;
        var j;
        var m;
        for (i = 0; i < k; i++) {
            counts.push(groups[i].length);
            m = mean(groups[i]);
            means.push(m);
            N += groups[i].length;
            grandSum += sum(groups[i]);
        }
        var grand = N ? grandSum / N : NaN;
        var ssB = 0;
        var ssW = 0;
        var d;
        for (i = 0; i < k; i++) {
            d = means[i] - grand;
            ssB += counts[i] * d * d;
            for (j = 0; j < groups[i].length; j++) {
                d = groups[i][j] - means[i];
                ssW += d * d;
            }
        }
        var df1 = k - 1;
        var df2 = N - k;
        var msB = df1 > 0 ? ssB / df1 : NaN;
        var msW = df2 > 0 ? ssW / df2 : NaN;
        var F = NaN;
        if (msW > 1e-15) F = msB / msW;
        else if (msB > 1e-12) F = Infinity;
        else F = 0;
        if (F < 0 && F > -1e-10) F = 0;
        var p = fPValue(F, df1, df2);
        return {
            ssBetween: ssB,
            ssWithin: ssW,
            ssTotal: ssB + ssW,
            df1: df1,
            df2: df2,
            msBetween: msB,
            msWithin: msW,
            F: F,
            p: p,
            means: means,
            grand: grand,
            counts: counts,
            N: N,
            k: k
        };
    }

    function logGamma(z) {
        if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
        z -= 1;
        var x = LANCZOS[0];
        var i;
        for (i = 1; i < LANCZOS.length; i++) x += LANCZOS[i] / (z + i);
        var t = z + 7.5;
        return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
    }

    function logBeta(a, b) {
        return logGamma(a) + logGamma(b) - logGamma(a + b);
    }

    function betacf(a, b, x) {
        var MAXIT = 300;
        var EPS = 3e-14;
        var FPMIN = 1e-300;
        var qab = a + b;
        var qap = a + 1;
        var qam = a - 1;
        var c = 1;
        var d = 1 - qab * x / qap;
        if (Math.abs(d) < FPMIN) d = FPMIN;
        d = 1 / d;
        var h = d;
        var m;
        for (m = 1; m <= MAXIT; m++) {
            var m2 = 2 * m;
            var aa = m * (b - m) * x / ((qam + m2) * (a + m2));
            d = 1 + aa * d;
            if (Math.abs(d) < FPMIN) d = FPMIN;
            c = 1 + aa / c;
            if (Math.abs(c) < FPMIN) c = FPMIN;
            d = 1 / d;
            h *= d * c;
            aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
            d = 1 + aa * d;
            if (Math.abs(d) < FPMIN) d = FPMIN;
            c = 1 + aa / c;
            if (Math.abs(c) < FPMIN) c = FPMIN;
            d = 1 / d;
            var del = d * c;
            h *= del;
            if (Math.abs(del - 1) < EPS) break;
        }
        return h;
    }

    function betaReg(a, b, x) {
        if (x <= 0) return 0;
        if (x >= 1) return 1;
        var bt = Math.exp(-logBeta(a, b) + a * Math.log(x) + b * Math.log(1 - x));
        if (x < (a + 1) / (a + b + 2)) return bt * betacf(a, b, x) / a;
        return 1 - bt * betacf(b, a, 1 - x) / b;
    }

    function fPValue(F, df1, df2) {
        if (!(df1 > 0) || !(df2 > 0) || !Number.isFinite(df1) || !Number.isFinite(df2)) return NaN;
        if (!Number.isFinite(F)) {
            if (F === Infinity) return 0;
            return NaN;
        }
        if (F <= 0) return 1;
        var x = (df1 * F) / (df1 * F + df2);
        var cdf = betaReg(df1 / 2, df2 / 2, x);
        var p = 1 - cdf;
        if (p < 0 && p > -1e-12) p = 0;
        if (p > 1) p = 1;
        return p;
    }

    function fCritical(df1, df2, alpha) {
        var a = alpha == null ? ALPHA : alpha;
        if (!(a > 0) || !(a < 1) || !(df1 > 0) || !(df2 > 0)) return NaN;
        var lo = 0;
        var hi = 1;
        var guard = 0;
        while (fPValue(hi, df1, df2) > a && guard < 60) {
            hi *= 2;
            guard += 1;
        }
        var k;
        for (k = 0; k < 80; k++) {
            var mid = 0.5 * (lo + hi);
            if (fPValue(mid, df1, df2) > a) lo = mid;
            else hi = mid;
        }
        return 0.5 * (lo + hi);
    }

    function fPdf(x, df1, df2) {
        if (!(x > 0) || !(df1 > 0) || !(df2 > 0)) return 0;
        var logF = -logBeta(df1 / 2, df2 / 2)
            + (df1 / 2) * Math.log(df1 / df2)
            + (df1 / 2 - 1) * Math.log(x)
            - ((df1 + df2) / 2) * Math.log(1 + (df1 / df2) * x);
        if (logF < -745) return 0;
        return Math.exp(logF);
    }

    function levene(groups, options) {
        var opts = options || {};
        var kind = opts.center || "mean";
        var squared = !!opts.squared;
        var centers = [];
        var aside = [];
        var zGroups = [];
        var signed = [];
        var i;
        var info;
        for (i = 0; i < groups.length; i++) {
            info = centerOf(groups[i], kind);
            centers.push(info.center);
            aside.push(info.aside);
            zGroups.push(distances(groups[i], info.center, squared));
            signed.push(distances(groups[i], info.center, false).map(function (z, j) {
                return groups[i][j] - info.center;
            }));
        }
        var anova = oneWay(zGroups);
        var signedAnova = oneWay(signed);
        return {
            center: kind,
            squared: squared,
            centers: centers,
            aside: aside,
            trimCount: kind === "trimmed" ? (aside[0] ? aside[0].filter(Boolean).length / 2 : 0) : 0,
            z: zGroups,
            anova: anova,
            signed: signedAnova
        };
    }

    function compare(groups, squared) {
        var meanR = levene(groups, { center: "mean", squared: squared });
        var medianR = levene(groups, { center: "median", squared: squared });
        var trimmedR = levene(groups, { center: "trimmed", squared: squared });
        var flags = [meanR, medianR, trimmedR].map(function (r) {
            return Number.isFinite(r.anova.p) && r.anova.p <= ALPHA;
        });
        var any = flags.some(Boolean);
        var all = flags.every(Boolean);
        return {
            mean: meanR,
            median: medianR,
            trimmed: trimmedR,
            alpha: ALPHA,
            disagree: any !== all
        };
    }

    function cloneGroups(groups) {
        return groups.map(function (g) { return g.slice(); });
    }

    function shiftGroup(groups, index, delta) {
        var next = cloneGroups(groups);
        var i;
        if (!next[index] || !delta) return next;
        for (i = 0; i < next[index].length; i++) next[index][i] += delta;
        return next;
    }

    function scaleGroup(groups, index, factor) {
        var next = cloneGroups(groups);
        var row = next[index];
        if (!row || !(factor > 0)) return next;
        var m = mean(row);
        var i;
        for (i = 0; i < row.length; i++) row[i] = m + (row[i] - m) * factor;
        return next;
    }

    function sliceGroups(groups, n) {
        return groups.map(function (g) { return g.slice(0, n); });
    }

    function buildSample(spec) {
        var rng = createRng(spec.seed);
        var k = spec.k;
        var pool = spec.pool || POOL;
        var n = Math.min(spec.n, pool);
        var points = [];
        var g;
        var i;
        var row;
        var visible;
        var m;
        var s;
        for (g = 0; g < k; g++) {
            visible = [];
            for (i = 0; i < n; i++) visible.push(gaussian(rng));
            m = mean(visible);
            s = Math.sqrt(variance(visible));
            if (!(s > 1e-8)) s = 1;
            row = [];
            for (i = 0; i < n; i++) {
                row.push(((visible[i] - m) / s) * spec.sds[g] + spec.locs[g]);
            }
            for (i = n; i < pool; i++) {
                row.push(gaussian(rng) * spec.sds[g] + spec.locs[g]);
            }
            points.push(row);
        }
        var outliers = spec.outliers || [];
        for (i = 0; i < outliers.length; i++) {
            var hit = outliers[i];
            if (points[hit.group] && hit.index < points[hit.group].length) {
                points[hit.group][hit.index] = hit.value;
            }
        }
        return {
            points: points,
            k: k,
            n: spec.n,
            pool: pool,
            sds: spec.sds.slice(),
            locs: spec.locs.slice(),
            seed: spec.seed,
            outliers: outliers.map(function (hit) {
                return { group: hit.group, index: hit.index, value: hit.value };
            })
        };
    }

    var PRESETS = {
        equal: {
            id: "equal",
            k: 3,
            n: 24,
            sds: [1, 1, 1],
            locs: [-2.5, 0, 2.5],
            seed: 11,
            outliers: []
        },
        hetero: {
            id: "hetero",
            k: 3,
            n: 24,
            sds: [1, 1, 3],
            locs: [0, 0, 0],
            seed: 4,
            outliers: []
        },
        outlier: {
            id: "outlier",
            k: 3,
            n: 20,
            sds: [1, 1, 1],
            locs: [0, 0, 0],
            seed: 8,
            outliers: [
                { group: 0, index: 0, value: 8 },
                { group: 0, index: 1, value: 9.5 }
            ]
        },
        large: {
            id: "large",
            k: 3,
            n: 100,
            sds: [1, 1, 1.2],
            locs: [0, 0, 0],
            seed: 15,
            outliers: []
        }
    };

    function presetSample(name, seed) {
        var spec = PRESETS[name];
        if (!spec) return null;
        var copy = {
            k: spec.k,
            n: spec.n,
            pool: POOL,
            sds: spec.sds.slice(),
            locs: spec.locs.slice(),
            seed: seed == null ? spec.seed : seed,
            outliers: spec.outliers.map(function (hit) {
                return { group: hit.group, index: hit.index, value: hit.value };
            })
        };
        var sample = buildSample(copy);
        sample.preset = name;
        return sample;
    }

    function h0Groups(dist, k, n, rng) {
        var groups = [];
        var g;
        var i;
        var row;
        for (g = 0; g < k; g++) {
            row = [];
            for (i = 0; i < n; i++) row.push(drawUnit(dist, rng));
            groups.push(row);
        }
        return groups;
    }

    function h0Once(dist, k, n, rng) {
        return compare(h0Groups(dist, k, n, rng), false);
    }

    return {
        POOL: POOL,
        ALPHA: ALPHA,
        TRIM: TRIM,
        PRESETS: PRESETS,
        createRng: createRng,
        gaussian: gaussian,
        drawUnit: drawUnit,
        mean: mean,
        median: median,
        variance: variance,
        trimmedMean: trimmedMean,
        centerOf: centerOf,
        distances: distances,
        oneWay: oneWay,
        fPValue: fPValue,
        fCritical: fCritical,
        fPdf: fPdf,
        betaReg: betaReg,
        levene: levene,
        compare: compare,
        shiftGroup: shiftGroup,
        scaleGroup: scaleGroup,
        sliceGroups: sliceGroups,
        buildSample: buildSample,
        presetSample: presetSample,
        h0Groups: h0Groups,
        h0Once: h0Once
    };
});
