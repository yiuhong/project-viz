/* Signal-detection measures shared by the two catalog pages.
   Inverse normal is Peter J. Acklam's rational approximation. */
(function (global) {
    var SQRT2 = Math.SQRT2;
    var INV_SQRT_2PI = 1 / Math.sqrt(2 * Math.PI);

    function normalPDF(x, mu, sigma) {
        if (mu === undefined) mu = 0;
        if (sigma === undefined) sigma = 1;
        var z = (x - mu) / sigma;
        return (INV_SQRT_2PI / sigma) * Math.exp(-0.5 * z * z);
    }

    function erf(x) {
        var sign = x < 0 ? -1 : 1;
        var ax = Math.abs(x);
        var t = 1 / (1 + 0.3275911 * ax);
        var poly = (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t);
        return sign * (1 - poly * Math.exp(-ax * ax));
    }

    function normalCDF(x, mu, sigma) {
        if (mu === undefined) mu = 0;
        if (sigma === undefined) sigma = 1;
        return 0.5 * (1 + erf((x - mu) / (sigma * SQRT2)));
    }

    function invNormalCDF(p) {
        if (p <= 0) return -Infinity;
        if (p >= 1) return Infinity;
        if (p === 0.5) return 0;

        var a = [
            -3.969683028665376e+01,
            2.209460984245205e+02,
            -2.759285104469687e+02,
            1.383577518672690e+02,
            -3.066479806614716e+01,
            2.506628277459239e+00
        ];
        var b = [
            -5.447609879822406e+01,
            1.615858368580409e+02,
            -1.556989798598866e+02,
            6.680131188771972e+01,
            -1.328068155288572e+01
        ];
        var c = [
            -7.784894002430293e-03,
            -3.223964580411365e-01,
            -2.400758277161838e+00,
            -2.549732539343734e+00,
            4.374664141464968e+00,
            2.938163982698783e+00
        ];
        var d = [
            7.784695709041462e-03,
            3.224671290700398e-01,
            2.445134137142996e+00,
            3.754408661907416e+00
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

    /* Hautus (1995) log-linear rule: add 0.5 to each cell. */
    function rates(counts, useHautus) {
        var sigTotal = counts.hits + counts.misses;
        var noiseTotal = counts.fas + counts.crs;
        var total = sigTotal + noiseTotal;
        var rawHR = sigTotal > 0 ? counts.hits / sigTotal : 0;
        var rawFAR = noiseTotal > 0 ? counts.fas / noiseTotal : 0;
        var accuracy = total > 0 ? (counts.hits + counts.crs) / total : 0;
        var hr = useHautus ? (counts.hits + 0.5) / (sigTotal + 1) : rawHR;
        var far = useHautus ? (counts.fas + 0.5) / (noiseTotal + 1) : rawFAR;
        var zHR = invNormalCDF(hr);
        var zFAR = invNormalCDF(far);
        var dPrime = zHR - zFAR;
        var c = -0.5 * (zHR + zFAR);
        var beta = Number.isFinite(dPrime) && Number.isFinite(c) ? Math.exp(dPrime * c) : NaN;
        return {
            sigTotal: sigTotal,
            noiseTotal: noiseTotal,
            total: total,
            rawHR: rawHR,
            rawFAR: rawFAR,
            accuracy: accuracy,
            hr: hr,
            far: far,
            zHR: zHR,
            zFAR: zFAR,
            dPrime: dPrime,
            c: c,
            beta: beta
        };
    }

    function fromParams(dPrime, c) {
        var lambda = c + dPrime / 2;
        var hr = 1 - normalCDF(lambda, dPrime, 1);
        var far = 1 - normalCDF(lambda, 0, 1);
        var zHR = dPrime / 2 - c;
        var zFAR = -dPrime / 2 - c;
        var beta = Math.exp(dPrime * c);
        return { lambda: lambda, hr: hr, far: far, zHR: zHR, zFAR: zFAR, beta: beta };
    }

    /* Hit rate and false-alarm rate at threshold lambda.
       Noise is N(0, 1). Signal is N(dPrime, sigmaS). */
    function rocPoint(lambda, dPrime, sigmaS) {
        if (sigmaS === undefined) sigmaS = 1;
        return {
            far: 1 - normalCDF(lambda, 0, 1),
            hr: 1 - normalCDF(lambda, dPrime, sigmaS)
        };
    }

    /* Area under a Gaussian ROC. Equals Φ(d′/√2) when σs = 1. */
    function computeAUC(dPrime, sigmaS) {
        if (sigmaS === undefined) sigmaS = 1;
        return normalCDF(dPrime / Math.sqrt(1 + sigmaS * sigmaS), 0, 1);
    }

    function randn() {
        var u = 0;
        var v = 0;
        while (u === 0) u = Math.random();
        while (v === 0) v = Math.random();
        return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    }

    var api = {
        normalPDF: normalPDF,
        normalCDF: normalCDF,
        invNormalCDF: invNormalCDF,
        rates: rates,
        fromParams: fromParams,
        rocPoint: rocPoint,
        computeAUC: computeAUC,
        randn: randn
    };

    global.SDTMath = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
