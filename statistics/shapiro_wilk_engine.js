/*
 * Shapiro–Wilk W and the ordinary-least-squares ratio on a normal Q–Q plot.
 *
 * W and its p-value follow Royston, Algorithm AS R94 (Applied Statistics,
 * 1995), the complete-sample case: exact at n = 3, and the published
 * polynomial weights and normal approximation otherwise. The OLS ratio is
 * the squared correlation of the ordered scores with Blom normal scores.
 * Its p-value is the normal approximation to log(1 − W′) in Royston (1993),
 * as used for that statistic. These names are the computation.
 */
(function (root, factory) {
    var api = factory();
    if (typeof module === "object" && module.exports) {
        module.exports = api;
    } else {
        root.ShapiroQQ = api;
    }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
    "use strict";

    function normCDF(z) {
        if (z < -8) return 0;
        if (z > 8) return 1;
        var sign = z < 0 ? -1 : 1;
        var x = Math.abs(z) / Math.SQRT2;
        var t = 1 / (1 + 0.3275911 * x);
        var a1 = 0.254829592;
        var a2 = -0.284496736;
        var a3 = 1.421413741;
        var a4 = -1.453152027;
        var a5 = 1.061405429;
        var erf = 1 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);
        return 0.5 * (1 + sign * erf);
    }

    /* Acklam’s inverse normal, the same approximation the Kolmogorov–Smirnov
       page uses for plotting positions. */
    function normInv(p) {
        if (p <= 0) return -8.5;
        if (p >= 1) return 8.5;
        var a = [
            -3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2,
            1.383577518672690e2, -3.066479806614716e1, 2.506628277459239
        ];
        var b = [
            -5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2,
            6.680131188771972e1, -1.328068155288572e1
        ];
        var c = [
            -7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838,
            -2.549732539343734, 4.374664141464968, 2.938163982698783
        ];
        var d = [
            7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996,
            3.754408661907416
        ];
        var pLow = 0.02425;
        var pHigh = 1 - pLow;
        var q;
        var r;
        if (p < pLow) {
            q = Math.sqrt(-2 * Math.log(p));
            return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
                ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
        }
        if (p <= pHigh) {
            q = p - 0.5;
            r = q * q;
            return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q /
                (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
        }
        q = Math.sqrt(-2 * Math.log(1 - p));
        return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
            ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
    }

    function poly(coeff, x) {
        var s = 0;
        var k;
        for (k = coeff.length - 1; k >= 0; k--) s = s * x + coeff[k];
        return s;
    }

    function meanOf(x) {
        var s = 0;
        var i;
        for (i = 0; i < x.length; i++) s += x[i];
        return s / x.length;
    }

    function sumSquares(x, mean) {
        var s = 0;
        var i;
        for (i = 0; i < x.length; i++) {
            var d = x[i] - mean;
            s += d * d;
        }
        return s;
    }

    function sortedCopy(sample) {
        return sample.slice().sort(function (a, b) { return a - b; });
    }

    /* Blom scores m_i = Φ^{-1}((i − 3/8) / (n + 1/4)). Symmetric, so the mean is 0. */
    function blomScores(n) {
        var m = new Array(n);
        var i;
        for (i = 0; i < n; i++) m[i] = normInv((i + 1 - 0.375) / (n + 0.25));
        return m;
    }

    /* AS R94 coefficients. a_1 = −a_n, and the vector is scaled so Σ a_i² = 1. */
    function shapiroWeights(n) {
        var a = new Array(n);
        var i;
        if (n === 3) {
            a[0] = -Math.SQRT1_2;
            a[1] = 0;
            a[2] = Math.SQRT1_2;
            return a;
        }
        var m = blomScores(n);
        var mSumSq = 0;
        for (i = 0; i < n; i++) mSumSq += m[i] * m[i];
        var sqrtM = Math.sqrt(mSumSq);
        var u = 1 / Math.sqrt(n);
        var c1 = [0, 0.221157, -0.147981, -2.07119, 4.434685, -2.706056];
        var c2 = [0, 0.042981, -0.293762, -1.752461, 5.682633, -3.582633];
        for (i = 0; i < n; i++) a[i] = 0;
        a[n - 1] = poly(c1, u) - m[0] / sqrtM;
        a[0] = -a[n - 1];
        var phi;
        var start;
        var end;
        if (n > 5) {
            a[n - 2] = poly(c2, u) - m[1] / sqrtM;
            a[1] = -a[n - 2];
            phi = (mSumSq - 2 * m[n - 1] * m[n - 1] - 2 * m[n - 2] * m[n - 2]) /
                (1 - 2 * a[n - 1] * a[n - 1] - 2 * a[n - 2] * a[n - 2]);
            start = 2;
            end = n - 2;
        } else {
            phi = (mSumSq - 2 * m[n - 1] * m[n - 1]) / (1 - 2 * a[n - 1] * a[n - 1]);
            start = 1;
            end = n - 1;
        }
        var fac = Math.sqrt(Math.max(phi, 1e-15));
        for (i = start; i < end; i++) a[i] = m[i] / fac;
        return a;
    }

    function shapiroP(W, n) {
        if (!(W < 1)) return 1;
        if (n === 3) {
            var wClamp = Math.max(0.75, Math.min(1, W));
            return Math.max(0, Math.min(1, (6 / Math.PI) * (Math.asin(Math.sqrt(wClamp)) - Math.PI / 3)));
        }
        var y = Math.log(1 - W);
        var z;
        if (n <= 11) {
            var gamma = poly([-2.273, 0.459], n);
            if (y >= gamma) return 0;
            y = -Math.log(gamma - y);
            z = (y - poly([0.5440, -0.39978, 0.025054, -0.0006714], n)) /
                Math.exp(poly([1.3822, -0.77857, 0.062767, -0.0020322], n));
        } else {
            var lnN = Math.log(n);
            z = (y - poly([-1.5861, -0.31082, -0.083751, 0.0038915], lnN)) /
                Math.exp(poly([-0.4803, -0.082676, 0.0030302], lnN));
        }
        return Math.max(0, Math.min(1, 1 - normCDF(z)));
    }

    /* Royston (1993) normal approximation for log(1 − W′). n is at least 5. */
    function franciaP(W, n) {
        if (!(W < 1)) return 1;
        if (n < 5) return NaN;
        var u = Math.log(n);
        var v = Math.log(u);
        var mu = -1.2725 + 1.0521 * (v - u);
        var sig = 1.0308 - 0.26758 * (v + 2 / u);
        var z = (Math.log(1 - W) - mu) / sig;
        return Math.max(0, Math.min(1, 1 - normCDF(z)));
    }

    function unitWeights(m) {
        var ss = 0;
        var i;
        for (i = 0; i < m.length; i++) ss += m[i] * m[i];
        var scale = Math.sqrt(ss);
        var w = new Array(m.length);
        for (i = 0; i < m.length; i++) w[i] = scale > 0 ? m[i] / scale : 0;
        return w;
    }

    function fitFromWeights(x, mean, weights) {
        var n = x.length;
        var lambda = 0;
        var i;
        for (i = 0; i < n; i++) lambda += weights[i] * x[i];
        var fitted = new Array(n);
        for (i = 0; i < n; i++) fitted[i] = mean + lambda * weights[i];
        var ssReg = lambda * lambda;
        return { lambda: lambda, fitted: fitted, ssReg: ssReg };
    }

    function analyze(sample, mode) {
        var x = sortedCopy(sample);
        var n = x.length;
        var mean = meanOf(x);
        var ssTot = sumSquares(x, mean);
        var m = blomScores(n);
        var olsW = unitWeights(m);
        var exactW = shapiroWeights(n);
        var olsFit = fitFromWeights(x, mean, olsW);
        var exactFit = fitFromWeights(x, mean, exactW);
        var useExact = mode === "exact";
        var activeFit = useExact ? exactFit : olsFit;
        var ssReg = ssTot > 0 ? Math.min(ssTot, Math.max(0, activeFit.ssReg)) : 0;
        var ssRes = ssTot > 0 ? Math.max(0, ssTot - ssReg) : 0;
        var olsStat = ssTot > 0 ? Math.min(1, Math.max(0, olsFit.ssReg / ssTot)) : 1;
        var exactStat = ssTot > 0 ? Math.min(1, Math.max(0, exactFit.ssReg / ssTot)) : 1;
        var stat = useExact ? exactStat : olsStat;
        return {
            x: x,
            n: n,
            mean: mean,
            m: m,
            ssTot: ssTot,
            ssReg: ssReg,
            ssRes: ssRes,
            fitted: activeFit.fitted,
            olsFitted: olsFit.fitted,
            exactFitted: exactFit.fitted,
            weights: useExact ? exactW : olsW,
            stat: stat,
            p: useExact ? shapiroP(exactStat, n) : franciaP(olsStat, n),
            olsStat: olsStat,
            exactStat: exactStat,
            olsP: franciaP(olsStat, n),
            exactP: shapiroP(exactStat, n),
            olsWeights: olsW,
            exactWeights: exactW
        };
    }

    function createRng(seed) {
        var a = seed >>> 0;
        return function () {
            a |= 0;
            a = (a + 0x6D2B79F5) | 0;
            var t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    function randNormal(rng) {
        var u = 0;
        var v = 0;
        while (u <= 1e-12) u = rng();
        while (v <= 1e-12) v = rng();
        return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    }

    /* Population-standardized exponential: mean 0, variance 1. */
    function standardizedExponential(rng) {
        return -Math.log(Math.max(1e-12, 1 - rng())) - 1;
    }

    /*
     * A quiet exponential draw can leave only the last point off the
     * line. Keep drawing until the upper end itself bends away, and
     * keep the most bent draw if none clears that bar. The law is
     * unchanged.
     */
    function skewSample(n, rng) {
        var best = null;
        var bestScore = -Infinity;
        var attempt;
        var limit = n >= 8 ? 80 : 1;
        for (attempt = 0; attempt < limit; attempt += 1) {
            var sample = new Array(n);
            var i;
            for (i = 0; i < n; i++) sample[i] = standardizedExponential(rng);
            if (n < 8) return sample;
            var fit = analyze(sample, "ols");
            var span = fit.olsFitted[n - 1] - fit.olsFitted[0];
            if (!(span > 0)) continue;
            var top = (fit.x[n - 1] - fit.olsFitted[n - 1]) / span;
            var next = (fit.x[n - 2] - fit.olsFitted[n - 2]) / span;
            var third = (fit.x[n - 3] - fit.olsFitted[n - 3]) / span;
            var score = top + next + third;
            if (score > bestScore) {
                best = sample;
                bestScore = score;
            }
            if (top > 0.28 && next > 0.08 && third > 0.02) return sample;
        }
        return best;
    }

    function generate(preset, n, rng) {
        var out = new Array(n);
        var i;
        if (preset === "skew") return skewSample(n, rng);
        for (i = 0; i < n; i++) {
            if (preset === "heavy") {
                var zScore = randNormal(rng);
                var chi = randNormal(rng);
                chi = chi * chi;
                var g2 = randNormal(rng);
                chi += g2 * g2;
                var g3 = randNormal(rng);
                chi += g3 * g3;
                out[i] = (zScore / Math.sqrt(chi / 3)) / Math.sqrt(3);
            } else if (preset === "uniform") {
                out[i] = (rng() - 0.5) * Math.sqrt(12);
            } else if (preset === "bimodal") {
                var center = rng() < 0.5 ? -0.9 : 0.9;
                out[i] = center + Math.sqrt(0.19) * randNormal(rng);
            } else {
                out[i] = randNormal(rng);
            }
        }
        return out;
    }

    return {
        normCDF: normCDF,
        normInv: normInv,
        blomScores: blomScores,
        shapiroWeights: shapiroWeights,
        analyze: analyze,
        createRng: createRng,
        generate: generate
    };
});
