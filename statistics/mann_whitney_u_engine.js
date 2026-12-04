/*
 * Mann–Whitney U from ranks and from pairwise wins.
 *
 * U for a group is its rank sum minus n(n+1)/2. That count is the
 * number of pairs it wins, plus half a pair when the scores tie.
 * The two counts add to n_A n_B. theta hat is U_B / (n_A n_B),
 * the sample estimate of P(B > A) + (1/2) P(B = A).
 *
 * Tied scores share the average of the ranks they occupy, so the
 * rank sums still add to N(N+1)/2.
 */
(function (root, factory) {
    var api = factory();
    if (typeof module === "object" && module.exports) {
        module.exports = api;
    } else {
        root.MannWhitneyU = api;
    }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
    "use strict";

    var PRESETS = {
        same: { a: [1, 5, 5], b: [5, 5, 9] },
        shift: { a: [1, 2, 3, 4], b: [3, 4, 5, 6] },
        apart: { a: [1, 2, 3], b: [8, 9, 10] }
    };

    function copy(values) {
        var out = [];
        var i;
        for (i = 0; i < values.length; i++) out.push(Number(values[i]));
        return out;
    }

    function median(values) {
        var s = copy(values).sort(function (a, b) { return a - b; });
        var n = s.length;
        if (!n) return NaN;
        if (n % 2 === 1) return s[(n - 1) / 2];
        return (s[n / 2 - 1] + s[n / 2]) / 2;
    }

    function analyze(aValues, bValues) {
        var a = copy(aValues);
        var b = copy(bValues);
        var nA = a.length;
        var nB = b.length;
        var N = nA + nB;
        if (nA < 1 || nB < 1) {
            throw new Error("MannWhitneyU: each group needs at least one score");
        }

        var items = [];
        var i;
        var j;
        for (i = 0; i < nA; i++) items.push({ group: "A", index: i, value: a[i] });
        for (j = 0; j < nB; j++) items.push({ group: "B", index: j, value: b[j] });
        items.sort(function (p, q) {
            if (p.value !== q.value) return p.value - q.value;
            if (p.group !== q.group) return p.group < q.group ? -1 : 1;
            return p.index - q.index;
        });

        var ranksA = new Array(nA);
        var ranksB = new Array(nB);
        var k = 0;
        while (k < N) {
            var end = k + 1;
            while (end < N && items[end].value === items[k].value) end += 1;
            var avg = ((k + 1) + end) / 2;
            var t;
            for (t = k; t < end; t++) {
                items[t].rank = avg;
                if (items[t].group === "A") ranksA[items[t].index] = avg;
                else ranksB[items[t].index] = avg;
            }
            k = end;
        }

        var RA = 0;
        var RB = 0;
        for (i = 0; i < nA; i++) RA += ranksA[i];
        for (j = 0; j < nB; j++) RB += ranksB[j];

        var matrix = [];
        var UB = 0;
        for (i = 0; i < nA; i++) {
            var row = new Array(nB);
            for (j = 0; j < nB; j++) {
                var cell = b[j] > a[i] ? 1 : (b[j] < a[i] ? 0 : 0.5);
                row[j] = cell;
                UB += cell;
            }
            matrix.push(row);
        }

        var pairs = nA * nB;
        var UA = pairs - UB;
        var minA = nA * (nA + 1) / 2;
        var minB = nB * (nB + 1) / 2;
        var medianA = median(a);
        var medianB = median(b);
        var theta = UB / pairs;
        var mediansEqual = medianA === medianB;
        var thetaIsHalf = Math.abs(theta - 0.5) < 1e-12;

        return {
            a: a,
            b: b,
            nA: nA,
            nB: nB,
            N: N,
            medianA: medianA,
            medianB: medianB,
            ranksA: ranksA,
            ranksB: ranksB,
            items: items,
            RA: RA,
            RB: RB,
            rankTotal: RA + RB,
            rankCheck: N * (N + 1) / 2,
            minA: minA,
            minB: minB,
            UAFromRanks: RA - minA,
            UBFromRanks: RB - minB,
            UA: UA,
            UB: UB,
            pairs: pairs,
            theta: theta,
            matrix: matrix,
            mediansEqual: mediansEqual,
            thetaIsHalf: thetaIsHalf,
            medianCallout: mediansEqual && !thetaIsHalf
        };
    }

    return {
        PRESETS: PRESETS,
        MIN_N: 2,
        MAX_N: 8,
        AXIS_MIN: 1,
        AXIS_MAX: 10,
        median: median,
        analyze: analyze
    };
});
