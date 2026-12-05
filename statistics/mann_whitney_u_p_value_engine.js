/*
 * Exact and normal p-values for the Mann–Whitney U statistic.
 *
 * U for group A counts pairs in which the A score is larger, plus
 * one half when the two scores tie. U_B is the rest of the n_A n_B
 * pairs. U_obs is the smaller of those two counts.
 *
 * With no ties, the null frequencies follow the Mann–Whitney /
 * Bellera recurrence. The mean is n1 n2 / 2. The no-tie standard
 * deviation is the square root of n1 n2 (n1 + n2 + 1) / 12.
 * With ties, that recurrence is not the exact null. The tie-corrected
 * standard deviation uses each tied value’s size in the pooled sample.
 */
(function (root, factory) {
    var api = factory();
    if (typeof module === "object" && module.exports) {
        module.exports = api;
    } else {
        root.MannWhitneyUPValue = api;
    }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
    "use strict";

    var PRESETS = {
        tied: { a: [1, 5, 5], b: [5, 5, 9] },
        split: { a: [1, 2, 3, 4], b: [5, 6, 7, 8] }
    };

    var LETTERS = "abcdefghijklmnopqrstuvwxyz";
    // Above this many deals the tied null is not enumerated. The
    // no-tie recurrence is not a substitute for it.
    var EXACT_TIE_MAX_DEALS = 50000;

    function binomial(n, k) {
        if (k < 0 || k > n) return 0;
        if (k === 0 || k === n) return 1;
        if (k > n - k) k = n - k;
        var c = 1;
        var i;
        for (i = 0; i < k; i++) {
            c = (c * (n - i)) / (i + 1);
        }
        return Math.round(c);
    }

    function mu(n1, n2) {
        return (n1 * n2) / 2;
    }

    function varianceNoTie(n1, n2) {
        return (n1 * n2 * (n1 + n2 + 1)) / 12;
    }

    function sigmaNoTie(n1, n2) {
        return Math.sqrt(varianceNoTie(n1, n2));
    }

    /*
     * Nachar’s printed tie formula. t_j is the size of tied value j
     * in the pooled sample. A singleton adds nothing, and with every
     * t_j = 1 the expression is the no-tie variance.
     */
    function varianceTies(n1, n2, tieSizes) {
        var N = n1 + n2;
        if (N < 2) return 0;
        var correction = 0;
        var j;
        var sizes = tieSizes || [];
        for (j = 0; j < sizes.length; j++) {
            var t = sizes[j];
            if (t > 1) correction += (t * t * t - t) / 12;
        }
        var inside = ((N * N * N - N) / 12) - correction;
        if (inside < 0 && inside > -1e-10) inside = 0;
        return (n1 * n2) / (N * (N - 1)) * inside;
    }

    function sigmaTies(n1, n2, tieSizes) {
        return Math.sqrt(varianceTies(n1, n2, tieSizes));
    }

    function normalCdf(x) {
        if (x === 0) return 0.5;
        if (x < -8) return 0;
        if (x > 8) return 1;
        var z = Math.abs(x) / Math.SQRT2;
        var t = 1 / (1 + 0.3275911 * z);
        var a1 = 0.254829592;
        var a2 = -0.284496736;
        var a3 = 1.421413741;
        var a4 = -1.453152027;
        var a5 = 1.061405429;
        var erf = 1 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-z * z);
        var p = 0.5 * (1 + (x < 0 ? -erf : erf));
        if (p < 0) return 0;
        if (p > 1) return 1;
        return p;
    }

    function normalTail(z, twoTailed) {
        var one = normalCdf(-Math.abs(z));
        if (!twoTailed) return one;
        var two = 2 * one;
        return two > 1 ? 1 : two;
    }

    /*
     * Frequency of each integer U. F(u|n1,n2) = F(u-n2|n1-1,n2) + F(u|n1,n2-1).
     * F is 0 when u is out of range, and F(0|n1,0) = F(0|0,n2) = 1.
     * The sum of the frequencies is C(n1+n2, n1).
     */
    function nullCounts(n1, n2) {
        var f = [];
        var a;
        var b;
        var u;
        for (a = 0; a <= n1; a++) {
            f[a] = [];
            for (b = 0; b <= n2; b++) {
                var maxU = a * b;
                var row = new Array(maxU + 1);
                for (u = 0; u <= maxU; u++) row[u] = 0;
                if (a === 0 || b === 0) {
                    row[0] = 1;
                } else {
                    var left = f[a - 1][b];
                    var below = f[a][b - 1];
                    for (u = 0; u <= maxU; u++) {
                        var fromLeft = u - b;
                        var c1 = fromLeft >= 0 && fromLeft < left.length ? left[fromLeft] : 0;
                        var c2 = u < below.length ? below[u] : 0;
                        row[u] = c1 + c2;
                    }
                }
                f[a][b] = row;
            }
        }
        var counts = f[n1][n2];
        var total = 0;
        for (u = 0; u < counts.length; u++) total += counts[u];
        return {
            counts: counts,
            total: total,
            pairs: n1 * n2,
            step: 1
        };
    }

    function uHalves(aValues, bValues) {
        var h = 0;
        var i;
        var j;
        for (i = 0; i < aValues.length; i++) {
            for (j = 0; j < bValues.length; j++) {
                if (aValues[i] > bValues[j]) h += 2;
                else if (aValues[i] === bValues[j]) h += 1;
            }
        }
        return h;
    }

    function eachCombination(n, k, fn) {
        if (k < 0 || k > n) return;
        var idx = [];
        var i;
        for (i = 0; i < k; i++) idx.push(i);
        if (k === 0 || k === n) {
            fn(idx);
            return;
        }
        fn(idx);
        while (true) {
            i = k - 1;
            while (i >= 0 && idx[i] === n - k + i) i -= 1;
            if (i < 0) break;
            idx[i] += 1;
            var j;
            for (j = i + 1; j < k; j++) idx[j] = idx[j - 1] + 1;
            fn(idx);
        }
    }

    function copyIndices(idx) {
        var out = [];
        var i;
        for (i = 0; i < idx.length; i++) out.push(idx[i]);
        return out;
    }

    /*
     * Integers 1..N when t < 2. Otherwise one tied block of size t
     * sits in the middle, and every other score is unique.
     */
    function pooledScores(N, t) {
        var scores = [];
        var i;
        if (t < 2) {
            for (i = 1; i <= N; i++) scores.push(i);
            return scores;
        }
        if (t > N) t = N;
        var below = Math.floor((N - t) / 2);
        var v = 1;
        for (i = 0; i < below; i++) scores.push(v++);
        var tie = v;
        for (i = 0; i < t; i++) scores.push(tie);
        v = tie + 1;
        while (scores.length < N) scores.push(v++);
        return scores;
    }

    function tieSizesOf(scores) {
        var counts = {};
        var i;
        for (i = 0; i < scores.length; i++) {
            var key = String(scores[i]);
            counts[key] = (counts[key] || 0) + 1;
        }
        var sizes = [];
        Object.keys(counts).forEach(function (key) {
            if (counts[key] > 1) sizes.push(counts[key]);
        });
        sizes.sort(function (a, b) { return a - b; });
        return sizes;
    }

    function valuesAt(scores, indices) {
        var out = [];
        var i;
        for (i = 0; i < indices.length; i++) out.push(scores[indices[i]]);
        return out;
    }

    function complement(n, indices) {
        var mark = {};
        var i;
        for (i = 0; i < indices.length; i++) mark[indices[i]] = true;
        var out = [];
        for (i = 0; i < n; i++) {
            if (!mark[i]) out.push(i);
        }
        return out;
    }

    function enumerateHalves(scores, n1) {
        var n = scores.length;
        var counts = {};
        var total = 0;
        var deals = [];
        eachCombination(n, n1, function (idx) {
            var chosen = copyIndices(idx);
            var a = valuesAt(scores, chosen);
            var b = valuesAt(scores, complement(n, chosen));
            var pairs = n1 * (n - n1);
            var half = uHalves(a, b);
            var halfB = pairs * 2 - half;
            var uA = half / 2;
            var uB = halfB / 2;
            var key = String(half);
            counts[key] = (counts[key] || 0) + 1;
            total += 1;
            deals.push({
                indices: chosen,
                half: half,
                uA: uA,
                uB: uB,
                uObs: uA < uB ? uA : uB,
                theta: pairs ? uB / pairs : NaN
            });
        });
        return { counts: counts, total: total, deals: deals, pairs: n1 * (n - n1) };
    }

    function halvesToArray(map, pairs) {
        var arr = new Array(pairs * 2 + 1);
        var h;
        for (h = 0; h <= pairs * 2; h++) arr[h] = 0;
        Object.keys(map).forEach(function (key) {
            arr[Number(key)] = map[key];
        });
        return arr;
    }

    function thetaOf(u, pairs) {
        return pairs ? (pairs - u) / pairs : NaN;
    }

    function midranks(values) {
        var order = [];
        var i;
        for (i = 0; i < values.length; i++) order.push(i);
        order.sort(function (p, q) {
            if (values[p] !== values[q]) return values[p] - values[q];
            return p - q;
        });
        var ranks = new Array(values.length);
        var k = 0;
        while (k < order.length) {
            var end = k + 1;
            while (end < order.length && values[order[end]] === values[order[k]]) end += 1;
            var avg = ((k + 1) + end) / 2;
            var t;
            for (t = k; t < end; t++) ranks[order[t]] = avg;
            k = end;
        }
        return ranks;
    }

    function winMatrix(aValues, bValues) {
        var cells = [];
        var uB = 0;
        var i;
        var j;
        for (i = 0; i < aValues.length; i++) {
            var row = [];
            for (j = 0; j < bValues.length; j++) {
                var cell = bValues[j] > aValues[i] ? 1 : (bValues[j] < aValues[i] ? 0 : 0.5);
                row.push(cell);
                uB += cell;
            }
            cells.push(row);
        }
        return { cells: cells, uB: uB };
    }

    function cardLabels(aValues, bValues) {
        var raw = [];
        var i;
        for (i = 0; i < aValues.length; i++) raw.push(aValues[i]);
        for (i = 0; i < bValues.length; i++) raw.push(bValues[i]);
        var tally = {};
        for (i = 0; i < raw.length; i++) {
            var key = String(raw[i]);
            tally[key] = (tally[key] || 0) + 1;
        }
        var seen = {};
        return raw.map(function (value) {
            var key = String(value);
            var label = key;
            if (tally[key] > 1) {
                var n = seen[key] || 0;
                seen[key] = n + 1;
                label = key + (LETTERS.charAt(n) || String(n + 1));
            }
            return { value: value, label: label };
        });
    }

    function preparePreset(aValues, bValues) {
        var cards = cardLabels(aValues, bValues);
        var scores = cards.map(function (card) { return card.value; });
        var ranks = midranks(scores);
        var nA = aValues.length;
        var listed = enumerateHalves(scores, nA);
        var observed = listed.deals[0];
        var halfA = observed.half;
        var pairs = listed.pairs;
        var halfB = pairs * 2 - halfA;
        var uA = halfA / 2;
        var uB = halfB / 2;
        return {
            cards: cards,
            ranks: ranks,
            nA: nA,
            nB: bValues.length,
            N: scores.length,
            pairs: pairs,
            totalDeals: listed.total,
            deals: listed.deals,
            counts: halvesToArray(listed.counts, pairs),
            uA: uA,
            uB: uB,
            uObs: Math.min(uA, uB),
            theta: pairs ? uB / pairs : NaN,
            halfA: halfA
        };
    }

    /*
     * Directional U is stored in half-units (2 per win, 1 per tie).
     * One tail is the side that contains the observed U.
     * Two tails are U <= U_obs and U >= pairs - U_obs, with U_obs the
     * smaller count, and each deal counted once.
     */
    function tailCounts(counts, observedHalf, pairs) {
        var maxHalf = pairs * 2;
        var small = observedHalf <= maxHalf - observedHalf ? observedHalf : maxHalf - observedHalf;
        var upper = maxHalf - small;
        var one = 0;
        var two = 0;
        var total = 0;
        var lowSide = observedHalf <= maxHalf - observedHalf;
        var h;
        for (h = 0; h <= maxHalf; h++) {
            var c = counts[h] || 0;
            if (!c) continue;
            total += c;
            if (h <= small || h >= upper) two += c;
            if (lowSide) {
                if (h <= observedHalf) one += c;
            } else if (h >= observedHalf) one += c;
        }
        return {
            one: one,
            two: two,
            total: total,
            pOne: total ? one / total : NaN,
            pTwo: total ? two / total : NaN
        };
    }

    function integerCountsToHalves(dist) {
        var pairs = dist.pairs;
        var arr = new Array(pairs * 2 + 1);
        var h;
        for (h = 0; h <= pairs * 2; h++) arr[h] = 0;
        var u;
        for (u = 0; u < dist.counts.length; u++) arr[u * 2] = dist.counts[u];
        return arr;
    }

    function bridge(n1, n2, uObs, t) {
        var N = n1 + n2;
        var pairs = n1 * n2;
        var tie = t < 2 ? 0 : t;
        if (tie > N) tie = N;
        var scores = pooledScores(N, tie);
        var tieSizes = tieSizesOf(scores);
        var sigma = tie ? sigmaTies(n1, n2, tieSizes) : sigmaNoTie(n1, n2);
        var mean = mu(n1, n2);
        var halfObs = Math.round(uObs * 2);
        if (halfObs < 0) halfObs = 0;
        if (halfObs > pairs * 2) halfObs = pairs * 2;
        var snapped = halfObs / 2;

        var exact = null;
        var exactSource = "none";
        if (!tie) {
            var dist = nullCounts(n1, n2);
            exact = {
                counts: integerCountsToHalves(dist),
                total: dist.total,
                step: 1,
                source: "recurrence"
            };
            exactSource = "recurrence";
        } else {
            var deals = binomial(N, n1);
            if (deals <= EXACT_TIE_MAX_DEALS) {
                var listed = enumerateHalves(scores, n1);
                exact = {
                    counts: halvesToArray(listed.counts, pairs),
                    total: listed.total,
                    step: 0.5,
                    source: "enumeration"
                };
                exactSource = "enumeration";
            } else {
                exactSource = "too-many-deals";
            }
        }

        var tails = exact ? tailCounts(exact.counts, halfObs, pairs) : null;
        var z = null;
        var normal = null;
        if (sigma > 0) {
            z = (snapped - mean) / sigma;
            normal = {
                z: z,
                pOne: normalTail(z, false),
                pTwo: normalTail(z, true)
            };
        }

        return {
            n1: n1,
            n2: n2,
            N: N,
            pairs: pairs,
            t: tie,
            tieSizes: tieSizes,
            scores: scores,
            mu: mean,
            sigma: sigma,
            variance: sigma * sigma,
            uObs: snapped,
            halfObs: halfObs,
            exact: exact,
            exactSource: exactSource,
            tails: tails,
            z: z,
            normal: normal
        };
    }

    return {
        PRESETS: PRESETS,
        MIN_N: 3,
        MAX_N: 15,
        MAX_TIE: 6,
        EXACT_TIE_MAX_DEALS: EXACT_TIE_MAX_DEALS,
        binomial: binomial,
        mu: mu,
        varianceNoTie: varianceNoTie,
        sigmaNoTie: sigmaNoTie,
        varianceTies: varianceTies,
        sigmaTies: sigmaTies,
        normalCdf: normalCdf,
        normalTail: normalTail,
        nullCounts: nullCounts,
        uHalves: uHalves,
        midranks: midranks,
        thetaOf: thetaOf,
        winMatrix: winMatrix,
        pooledScores: pooledScores,
        tieSizesOf: tieSizesOf,
        preparePreset: preparePreset,
        tailCounts: tailCounts,
        enumerateHalves: enumerateHalves,
        bridge: bridge
    };
});
