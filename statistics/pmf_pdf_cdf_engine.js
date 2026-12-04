/*
 * PMF, PDF, and CDF values for the probability visualizer.
 *
 * A discrete CDF is right-continuous: F(x) = P(X ≤ x). The jump at a
 * mass point equals the PMF there. A continuous probability is a
 * difference of CDF values, so a single point has probability 0.
 * Histogram bars use height = probability / width. End bins absorb
 * whatever mass sits outside the drawn window, so the areas sum to 1.
 *
 * The normal CDF is the Abramowitz and Stegun 7.1.26 approximation
 * to the error function. It is a drawing aid, not a cited lesson.
 */
(function (root, factory) {
    var api = factory();
    if (typeof module === "object" && module.exports) {
        module.exports = api;
    } else {
        root.PmfPdfCdf = api;
    }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
    "use strict";

    var BRIDGE_LO = -4;
    var BRIDGE_HI = 4;

    function binomialPmf(n, p, k) {
        n = Math.round(Number(n));
        if (!Number.isFinite(n) || n < 0 || !Number.isFinite(p) || p < 0 || p > 1) return NaN;
        if (!Number.isFinite(k) || Math.abs(k - Math.round(k)) > 1e-8) return 0;
        k = Math.round(k);
        if (k < 0 || k > n) return 0;
        if (p === 0) return k === 0 ? 1 : 0;
        if (p === 1) return k === n ? 1 : 0;
        var q = 1 - p;
        var prob = Math.pow(q, n);
        var i;
        for (i = 0; i < k; i++) {
            prob *= ((n - i) / (i + 1)) * (p / q);
        }
        return prob;
    }

    function binomialCdf(n, p, x) {
        n = Math.round(Number(n));
        if (!Number.isFinite(n) || n < 0 || !Number.isFinite(p) || p < 0 || p > 1) return NaN;
        if (!Number.isFinite(x)) return NaN;
        if (x < 0) return 0;
        var last = Math.min(n, Math.floor(x + 1e-12));
        var sum = 0;
        var k;
        for (k = 0; k <= last; k++) sum += binomialPmf(n, p, k);
        return sum;
    }

    function binomialProbs(n, p) {
        n = Math.round(Number(n));
        var out = [];
        var k;
        for (k = 0; k <= n; k++) out.push(binomialPmf(n, p, k));
        return out;
    }

    function diePmf(k) {
        if (!Number.isFinite(k) || Math.abs(k - Math.round(k)) > 1e-8) return 0;
        k = Math.round(k);
        return k >= 1 && k <= 6 ? 1 / 6 : 0;
    }

    function dieCdf(x) {
        if (!Number.isFinite(x)) return NaN;
        if (x < 1) return 0;
        if (x >= 6) return 1;
        return Math.floor(x + 1e-12) / 6;
    }

    function dieProbs() {
        return [1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6];
    }

    function discreteJump(cdf, k) {
        var before = cdf(k - 1e-8);
        var after = cdf(k);
        return { before: before, after: after, height: after - before };
    }

    function uniformPdf(a, b, x) {
        if (!(b > a) || !Number.isFinite(x)) return NaN;
        return x >= a && x <= b ? 1 / (b - a) : 0;
    }

    function uniformCdf(a, b, x) {
        if (!(b > a) || !Number.isFinite(x)) return NaN;
        if (x < a) return 0;
        if (x >= b) return 1;
        return (x - a) / (b - a);
    }

    function uniformProb(a, b, lo, hi) {
        if (!(b > a) || !Number.isFinite(lo) || !Number.isFinite(hi)) return NaN;
        if (hi < lo) {
            var swap = lo;
            lo = hi;
            hi = swap;
        }
        return uniformCdf(a, b, hi) - uniformCdf(a, b, lo);
    }

    function normalPdf(mu, sigma, x) {
        if (!(sigma > 0) || !Number.isFinite(mu) || !Number.isFinite(x)) return NaN;
        var z = (x - mu) / sigma;
        return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
    }

    function normalCdf(mu, sigma, x) {
        if (!(sigma > 0) || !Number.isFinite(mu) || !Number.isFinite(x)) return NaN;
        var z = (x - mu) / sigma;
        if (z < -8) return 0;
        if (z > 8) return 1;
        var sign = z < 0 ? -1 : 1;
        var ax = Math.abs(z) / Math.SQRT2;
        var t = 1 / (1 + 0.3275911 * ax);
        var a1 = 0.254829592;
        var a2 = -0.284496736;
        var a3 = 1.421413741;
        var a4 = -1.453152027;
        var a5 = 1.061405429;
        var erf = 1 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-ax * ax);
        return 0.5 * (1 + sign * erf);
    }

    function normalProb(mu, sigma, lo, hi) {
        if (!(sigma > 0) || !Number.isFinite(lo) || !Number.isFinite(hi)) return NaN;
        if (hi < lo) {
            var swap = lo;
            lo = hi;
            hi = swap;
        }
        return normalCdf(mu, sigma, hi) - normalCdf(mu, sigma, lo);
    }

    function densityHistogram(cdf, lo, hi, bins) {
        bins = Math.round(Number(bins));
        if (!(hi > lo) || !Number.isFinite(bins) || bins < 1) return null;
        var width = (hi - lo) / bins;
        var probs = [];
        var heights = [];
        var edges = [];
        var i;
        var left;
        var right;
        var prob;
        for (i = 0; i <= bins; i++) edges.push(lo + i * width);
        for (i = 0; i < bins; i++) {
            left = edges[i];
            right = edges[i + 1];
            if (i === 0) prob = cdf(right);
            else if (i === bins - 1) prob = 1 - cdf(left);
            else prob = cdf(right) - cdf(left);
            if (prob < 0 && prob > -1e-12) prob = 0;
            probs.push(prob);
            heights.push(prob / width);
        }
        var area = 0;
        for (i = 0; i < probs.length; i++) area += probs[i];
        return {
            lo: lo,
            hi: hi,
            bins: bins,
            width: width,
            edges: edges,
            probs: probs,
            heights: heights,
            area: area
        };
    }

    function bridgeHistogram(bins) {
        return densityHistogram(function (x) {
            return normalCdf(0, 1, x);
        }, BRIDGE_LO, BRIDGE_HI, bins);
    }

    function createRng(seed) {
        var s = seed >>> 0;
        if (s === 0) s = 1;
        return function () {
            s |= 0;
            s = (s + 0x6D2B79F5) | 0;
            var t = Math.imul(s ^ (s >>> 15), 1 | s);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    function sampleIndex(weights, rng) {
        var total = 0;
        var i;
        for (i = 0; i < weights.length; i++) total += weights[i];
        if (!(total > 0)) return 0;
        var u = rng() * total;
        var cum = 0;
        for (i = 0; i < weights.length; i++) {
            cum += weights[i];
            if (u < cum) return i;
        }
        return weights.length - 1;
    }

    function sampleCounts(weights, n, rng) {
        var counts = [];
        var i;
        for (i = 0; i < weights.length; i++) counts.push(0);
        for (i = 0; i < n; i++) counts[sampleIndex(weights, rng)] += 1;
        return counts;
    }

    return {
        BRIDGE_LO: BRIDGE_LO,
        BRIDGE_HI: BRIDGE_HI,
        binomialPmf: binomialPmf,
        binomialCdf: binomialCdf,
        binomialProbs: binomialProbs,
        diePmf: diePmf,
        dieCdf: dieCdf,
        dieProbs: dieProbs,
        discreteJump: discreteJump,
        uniformPdf: uniformPdf,
        uniformCdf: uniformCdf,
        uniformProb: uniformProb,
        normalPdf: normalPdf,
        normalCdf: normalCdf,
        normalProb: normalProb,
        densityHistogram: densityHistogram,
        bridgeHistogram: bridgeHistogram,
        createRng: createRng,
        sampleIndex: sampleIndex,
        sampleCounts: sampleCounts
    };
});
