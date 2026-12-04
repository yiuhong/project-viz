/*
 * Q–Q correlation for location-scale families and for one-shape families.
 *
 * W′ is the squared correlation of the ordered sample with reference
 * scores m_i = Q((i − 3/8) / (n + 1/4)). That is a Shapiro–Francia-style
 * ratio on Blom plotting positions, not Shapiro–Wilk W. The pointwise
 * band uses the asymptotic standard error of an order statistic,
 * σ̂ / f(m_i) * sqrt(p_i (1 − p_i) / n), at ±1.96.
 *
 * Quantiles are closed form for the exponential, uniform, logistic, and
 * Gumbel laws. The normal quantile is Acklam’s rational approximation.
 * Gamma and Student’s t quantiles invert the regularized incomplete
 * gamma and beta functions by bisection.
 */
(function (root, factory) {
    var api = factory();
    if (typeof module === "object" && module.exports) {
        module.exports = api;
    } else {
        root.ShapiroExt = api;
    }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
    "use strict";

    var POINTWISE_Z = 1.96;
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

    /* Acklam’s inverse normal. Same coefficients as the sibling engine. */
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

    function logGamma(z) {
        if (z < 0.5) {
            return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
        }
        z -= 1;
        var x = LANCZOS[0];
        var i;
        for (i = 1; i < LANCZOS.length; i++) x += LANCZOS[i] / (z + i);
        var t = z + 7.5;
        return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
    }

    /* Regularized lower incomplete gamma P(s, x). Series when x < s + 1,
       continued fraction for the upper tail otherwise (Numerical Recipes). */
    function gammaPSeries(s, x) {
        var ap = s;
        var sum = 1 / s;
        var del = sum;
        var n;
        for (n = 0; n < 400; n++) {
            ap += 1;
            del *= x / ap;
            sum += del;
            if (Math.abs(del) < Math.abs(sum) * 1e-15) break;
        }
        return sum * Math.exp(-x + s * Math.log(x) - logGamma(s));
    }

    function gammaQCF(s, x) {
        var FPMIN = 1e-300;
        var b = x + 1 - s;
        var c = 1 / FPMIN;
        var d = 1 / b;
        var h = d;
        var i;
        for (i = 1; i <= 400; i++) {
            var an = -i * (i - s);
            b += 2;
            d = an * d + b;
            if (Math.abs(d) < FPMIN) d = FPMIN;
            c = b + an / c;
            if (Math.abs(c) < FPMIN) c = FPMIN;
            d = 1 / d;
            var del = d * c;
            h *= del;
            if (Math.abs(del - 1) < 1e-14) break;
        }
        return Math.exp(-x + s * Math.log(x) - logGamma(s)) * h;
    }

    function gammaCDF(shape, x) {
        if (!(shape > 0)) return NaN;
        if (x <= 0) return 0;
        if (x < shape + 1) {
            var p = gammaPSeries(shape, x);
            return p < 0 ? 0 : p > 1 ? 1 : p;
        }
        var q = gammaQCF(shape, x);
        var lower = 1 - q;
        return lower < 0 ? 0 : lower > 1 ? 1 : lower;
    }

    function gammaPDF(shape, x) {
        if (!(shape > 0) || x <= 0) return 0;
        var logF = (shape - 1) * Math.log(x) - x - logGamma(shape);
        if (logF < -745) return 0;
        if (logF > 700) return Infinity;
        return Math.exp(logF);
    }

    function gammaQuantile(p, shape) {
        if (!(shape > 0) || !(p > 0)) return 0;
        if (p >= 1) return Infinity;
        var nu = 2 * shape;
        var z = normInv(Math.min(1 - 1e-12, Math.max(1e-12, p)));
        var wh = 1 - 2 / (9 * nu) + z * Math.sqrt(2 / (9 * nu));
        var guess = wh > 0 ? 0.5 * nu * wh * wh * wh : shape;
        if (!(guess > 0)) guess = shape;
        var lo = 0;
        var hi = Math.max(guess, 1e-8);
        var guard = 0;
        while (gammaCDF(shape, hi) < p && guard < 80) {
            hi *= 2;
            guard += 1;
        }
        var x = Math.min(Math.max(guess, lo + 1e-16), hi);
        var step;
        for (step = 0; step < 12; step++) {
            var pdf = gammaPDF(shape, x);
            if (!(pdf > 0) || !isFinite(pdf)) break;
            var next = x - (gammaCDF(shape, x) - p) / pdf;
            if (!(next > lo) || !(next < hi)) break;
            if (Math.abs(next - x) <= 1e-12 * (1 + next)) return next;
            x = next;
        }
        var a = lo;
        var b = hi;
        var k;
        for (k = 0; k < 80; k++) {
            var mid = 0.5 * (a + b);
            if (gammaCDF(shape, mid) < p) a = mid;
            else b = mid;
        }
        return 0.5 * (a + b);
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

    function tCDF(t, nu) {
        if (!(nu > 0)) return NaN;
        if (t === 0) return 0.5;
        var x = nu / (nu + t * t);
        var tail = 0.5 * betaReg(0.5 * nu, 0.5, x);
        return t > 0 ? 1 - tail : tail;
    }

    function tPDF(t, nu) {
        if (!(nu > 0)) return NaN;
        var logC = logGamma(0.5 * (nu + 1)) - logGamma(0.5 * nu) - 0.5 * Math.log(nu * Math.PI);
        var logF = logC - 0.5 * (nu + 1) * Math.log(1 + t * t / nu);
        if (logF < -745) return 0;
        return Math.exp(logF);
    }

    function tQuantile(p, nu) {
        if (!(nu > 0)) return NaN;
        if (!(p > 0)) return -Infinity;
        if (p >= 1) return Infinity;
        if (p < 0.5) return -tQuantile(1 - p, nu);
        if (Math.abs(p - 0.5) < 1e-15) return 0;
        if (Math.abs(nu - 1) < 1e-12) return Math.tan(Math.PI * (p - 0.5));
        var z = normInv(Math.min(p, 1 - 1e-12));
        var hi = Math.max(Math.abs(z), 1);
        var guard = 0;
        while (tCDF(hi, nu) < p && guard < 80) {
            hi *= 2;
            guard += 1;
        }
        var a = 0;
        var b = hi;
        var x = Math.min(Math.max(z, 0), hi);
        var step;
        for (step = 0; step < 8; step++) {
            var pdf = tPDF(x, nu);
            if (!(pdf > 0)) break;
            var next = x - (tCDF(x, nu) - p) / pdf;
            if (!(next > a) || !(next < b)) break;
            if (Math.abs(next - x) <= 1e-12 * (1 + Math.abs(next))) return next;
            x = next;
        }
        var k;
        for (k = 0; k < 80; k++) {
            var mid = 0.5 * (a + b);
            if (tCDF(mid, nu) < p) a = mid;
            else b = mid;
        }
        return 0.5 * (a + b);
    }

    function logisticQuantile(p) {
        return Math.log(p / (1 - p));
    }

    function gumbelQuantile(p) {
        return -Math.log(-Math.log(p));
    }

    function exponentialQuantile(p) {
        return -Math.log(1 - p);
    }

    /* Standard uniform on (−1/2, 1/2): midpoint 0, width 1. */
    function uniformQuantile(p) {
        return p - 0.5;
    }

    function standardQuantile(family, p, shape) {
        if (family === "normal") return normInv(p);
        if (family === "exponential") return exponentialQuantile(p);
        if (family === "uniform") return uniformQuantile(p);
        if (family === "logistic") return logisticQuantile(p);
        if (family === "gumbel") return gumbelQuantile(p);
        if (family === "gamma") return gammaQuantile(p, shape);
        if (family === "t") return tQuantile(p, shape);
        return NaN;
    }

    function standardDensity(family, x, shape) {
        if (family === "normal") {
            return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
        }
        if (family === "exponential") return x < 0 ? 0 : Math.exp(-x);
        if (family === "uniform") return x > -0.5 && x < 0.5 ? 1 : 0;
        if (family === "logistic") {
            var e = Math.exp(-x);
            var den = 1 + e;
            return e / (den * den);
        }
        if (family === "gumbel") return Math.exp(-x - Math.exp(-x));
        if (family === "gamma") return gammaPDF(shape, x);
        if (family === "t") return tPDF(x, shape);
        return NaN;
    }

    /* Blom plotting position, 1-based i. */
    function blomP(i, n) {
        return (i - 0.375) / (n + 0.25);
    }

    function referenceScores(family, n, shape) {
        var m = new Array(n);
        var p = new Array(n);
        var i;
        for (i = 1; i <= n; i++) {
            p[i - 1] = blomP(i, n);
            m[i - 1] = standardQuantile(family, p[i - 1], shape);
        }
        return { m: m, p: p };
    }

    function applyLocationScale(z, mu, sigma) {
        var out = new Array(z.length);
        var i;
        for (i = 0; i < z.length; i++) out[i] = mu + sigma * z[i];
        return out;
    }

    function meanOf(x) {
        var s = 0;
        var i;
        for (i = 0; i < x.length; i++) s += x[i];
        return s / x.length;
    }

    /*
     * OLS of ordered x on m, with an intercept. W′ = SS_reg / SS_total.
     * densityAt(m_i), when supplied, builds the pointwise ±1.96 band
     * around the fitted line. sigmaHat is the absolute slope.
     */
    function fitQQ(sample, m, p, densityAt) {
        var x = sample.slice().sort(function (a, b) { return a - b; });
        var n = x.length;
        var xBar = meanOf(x);
        var mBar = meanOf(m);
        var smm = 0;
        var smx = 0;
        var ssTot = 0;
        var i;
        for (i = 0; i < n; i++) {
            var dm = m[i] - mBar;
            var dx = x[i] - xBar;
            smm += dm * dm;
            smx += dm * dx;
            ssTot += dx * dx;
        }
        var slope = smm > 0 ? smx / smm : 0;
        var intercept = xBar - slope * mBar;
        var fitted = new Array(n);
        var ssReg = 0;
        for (i = 0; i < n; i++) {
            fitted[i] = intercept + slope * m[i];
            var d = fitted[i] - xBar;
            ssReg += d * d;
        }
        if (ssTot > 0) ssReg = Math.min(ssTot, Math.max(0, ssReg));
        var ssRes = ssTot > 0 ? ssTot - ssReg : 0;
        var r2 = ssTot > 0 ? ssReg / ssTot : 1;
        var se = null;
        var lo = null;
        var hi = null;
        if (typeof densityAt === "function" && p) {
            se = new Array(n);
            lo = new Array(n);
            hi = new Array(n);
            var sigmaHat = Math.abs(slope);
            for (i = 0; i < n; i++) {
                var f = densityAt(m[i], i);
                var width;
                if (!(f > 0) || !isFinite(f)) width = Infinity;
                else width = sigmaHat * Math.sqrt(p[i] * (1 - p[i]) / n) / f;
                se[i] = width;
                lo[i] = fitted[i] - POINTWISE_Z * width;
                hi[i] = fitted[i] + POINTWISE_Z * width;
            }
        }
        return {
            x: x,
            n: n,
            mean: xBar,
            slope: slope,
            intercept: intercept,
            fitted: fitted,
            ssReg: ssReg,
            ssRes: ssRes,
            ssTot: ssTot,
            r2: r2,
            se: se,
            lo: lo,
            hi: hi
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

    function uniforms(n, rng) {
        var u = new Array(n);
        var i;
        for (i = 0; i < n; i++) {
            var v = rng();
            if (v < 1e-8) v = 1e-8;
            if (v > 1 - 1e-8) v = 1 - 1e-8;
            u[i] = v;
        }
        return u;
    }

    function sampleFromUniforms(family, u, shape) {
        var out = new Array(u.length);
        var i;
        for (i = 0; i < u.length; i++) out[i] = standardQuantile(family, u[i], shape);
        return out;
    }

    return {
        POINTWISE_Z: POINTWISE_Z,
        normCDF: normCDF,
        normInv: normInv,
        logGamma: logGamma,
        gammaCDF: gammaCDF,
        gammaPDF: gammaPDF,
        gammaQuantile: gammaQuantile,
        betaReg: betaReg,
        tCDF: tCDF,
        tPDF: tPDF,
        tQuantile: tQuantile,
        exponentialQuantile: exponentialQuantile,
        uniformQuantile: uniformQuantile,
        logisticQuantile: logisticQuantile,
        gumbelQuantile: gumbelQuantile,
        standardQuantile: standardQuantile,
        standardDensity: standardDensity,
        blomP: blomP,
        referenceScores: referenceScores,
        applyLocationScale: applyLocationScale,
        fitQQ: fitQQ,
        createRng: createRng,
        uniforms: uniforms,
        sampleFromUniforms: sampleFromUniforms
    };
});
