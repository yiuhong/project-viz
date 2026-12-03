/* Critical values: a table for n of 1, 4, 10, 25, and 50 at
   α = 0.10, 0.05, and 0.01. Otherwise Stephens’s approximation
   c(α) / (sqrt(n) + 0.12 + 0.11/sqrt(n)). The page labels that
   second case "Approximated". The name is the computation, not a
   teaching citation. */
var EXACT_KS_TABLE = {
  1: { '0.10': 0.9500, '0.05': 0.9750, '0.01': 0.9950 },
  4: { '0.10': 0.5647, '0.05': 0.6239, '0.01': 0.7341 },
  10: { '0.10': 0.3687, '0.05': 0.4092, '0.01': 0.4860 },
  25: { '0.10': 0.2377, '0.05': 0.2640, '0.01': 0.3166 },
  50: { '0.10': 0.1696, '0.05': 0.1884, '0.01': 0.2260 }
};
var STEPHENS_C = { '0.10': 1.22385, '0.05': 1.35810, '0.01': 1.62762 };

function alphaKey(alpha) {
  if (Math.abs(alpha - 0.10) < 1e-9) return '0.10';
  if (Math.abs(alpha - 0.05) < 1e-9) return '0.05';
  if (Math.abs(alpha - 0.01) < 1e-9) return '0.01';
  return '0.05';
}

function critInfo(n, alpha) {
  var key = alphaKey(alpha);
  var row = EXACT_KS_TABLE[n];
  if (row && row[key] !== undefined) {
    return { value: row[key], source: 'Table entry' };
  }
  var cAlpha = STEPHENS_C[key] || STEPHENS_C['0.05'];
  var root = Math.sqrt(n);
  return { value: cAlpha / (root + 0.12 + 0.11 / root), source: 'Approximated' };
}

function normCDF(x, mu, sigma) {
  var z = (x - mu) / sigma;
  var t = 1 / (1 + 0.2316419 * Math.abs(z));
  var d = 0.3989422804014327 * Math.exp(-0.5 * z * z);
  var p = d * t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z >= 0 ? 1 - p : p;
}

function normPDF(x, mu, sigma) {
  var z = (x - mu) / sigma;
  return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
}

function normInv(p, mu, sigma) {
  var clamped = Math.max(1e-7, Math.min(1 - 1e-7, p));
  var a = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02, 1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00];
  var b = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02, 6.680131188771972e+01, -1.328068155288572e+01];
  var c = [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00, -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00];
  var d = [7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00, 3.754408661907416e+00];
  var pLow = 0.02425;
  var pHigh = 1 - pLow;
  var q, r, z;
  if (clamped < pLow) {
    q = Math.sqrt(-2 * Math.log(clamped));
    z = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  } else if (clamped <= pHigh) {
    q = clamped - 0.5;
    r = q * q;
    z = (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  } else {
    q = Math.sqrt(-2 * Math.log(1 - clamped));
    z = -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  return mu + sigma * z;
}

function randNorm(mu, sigma) {
  var u1 = 0;
  var u2 = Math.random();
  while (u1 <= 1e-12) u1 = Math.random();
  var z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  return mu + sigma * z;
}

function randExp(lambda) {
  var u = 0;
  while (u <= 1e-12) u = Math.random();
  return -Math.log(u) / lambda;
}

function expCDF(x, lambda) {
  return x <= 0 ? 0 : 1 - Math.exp(-lambda * x);
}

function expInv(p, lambda) {
  var clamped = Math.max(0, Math.min(1 - 1e-7, p));
  return -Math.log(1 - clamped) / lambda;
}

function bimodalCDF(x, delta) {
  return 0.5 * normCDF(x, -delta, 0.7) + 0.5 * normCDF(x, delta, 0.7);
}

function bimodalPDF(x, delta) {
  return 0.5 * normPDF(x, -delta, 0.7) + 0.5 * normPDF(x, delta, 0.7);
}

function bimodalInv(p, delta) {
  var target = Math.max(1e-7, Math.min(1 - 1e-7, p));
  var lo = -delta - 6;
  var hi = delta + 6;
  var x = normInv(target, 0, Math.sqrt(delta * delta + 0.49));
  x = Math.max(lo + 1e-6, Math.min(hi - 1e-6, x));
  for (var iter = 0; iter < 16; iter++) {
    var f = bimodalCDF(x, delta) - target;
    if (Math.abs(f) < 1e-11) break;
    if (f < 0) lo = x;
    else hi = x;
    var df = bimodalPDF(x, delta);
    var xNext = df > 1e-14 ? x - f / df : 0.5 * (lo + hi);
    if (xNext <= lo || xNext >= hi) x = 0.5 * (lo + hi);
    else x = xNext;
  }
  return x;
}

function computeKSFromU(sortedU) {
  var n = sortedU.length;
  var maxD = -1;
  var best = { D: 0, idx: 0, empY: 0, theoY: 0 };
  for (var i = 0; i < n; i++) {
    var u = sortedU[i];
    var dPlus = (i + 1) / n - u;
    var dMinus = u - i / n;
    if (dPlus > maxD) {
      maxD = dPlus;
      best = { D: maxD, idx: i, empY: (i + 1) / n, theoY: u };
    }
    if (dMinus > maxD) {
      maxD = dMinus;
      best = { D: maxD, idx: i, empY: i / n, theoY: u };
    }
  }
  return best;
}

function ksApproxPDF(d, n) {
  if (n === 1) return (d >= 0.5 && d <= 1) ? 2 : 0;
  if (d <= 0.5 / n || d >= 1) return 0;
  var scale = Math.sqrt(n) + 0.12 + 0.11 / Math.sqrt(n);
  var z = d * scale;
  if (z < 0.05) return 0;
  var sum = 0;
  var k;
  if (z < 0.35) {
    var pi2 = Math.PI * Math.PI;
    for (k = 1; k <= 12; k++) {
      var m = 2 * k - 1;
      var a = (m * m * pi2) / (8 * z * z);
      if (a > 60) break;
      sum += (2 * a / z - 1 / z) * Math.exp(-a);
    }
    return Math.max(0, (Math.sqrt(2 * Math.PI) / z) * sum * scale);
  }
  for (k = 1; k <= 25; k++) {
    var sign = (k % 2 === 1) ? 1 : -1;
    var expTerm = Math.exp(-2 * k * k * z * z);
    sum += sign * k * k * expTerm;
    if (k * k * expTerm < 1e-12) break;
  }
  return Math.max(0, 8 * z * sum * scale);
}

function quantile(sortedArr, p) {
  if (!sortedArr.length) return 0;
  var idx = (sortedArr.length - 1) * p;
  var lo = Math.floor(idx);
  var hi = Math.ceil(idx);
  if (lo === hi) return sortedArr[lo];
  return sortedArr[lo] + (sortedArr[hi] - sortedArr[lo]) * (idx - lo);
}

function svgEl(tag, attrs, text) {
  var el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  if (attrs) {
    Object.keys(attrs).forEach(function (key) {
      if (attrs[key] != null) el.setAttribute(key, attrs[key]);
    });
  }
  if (text != null) el.textContent = text;
  return el;
}

function palette() {
  return {
    density: statsViz.color('--viz-density'),
    densityWash: statsViz.rgba('--viz-density', 0.16),
    sample: statsViz.color('--viz-group-b'),
    gap: statsViz.color('--viz-mean'),
    gapWash: statsViz.rgba('--viz-mean', 0.12),
    amber: statsViz.color('--viz-group-c'),
    nullInk: statsViz.color('--viz-null'),
    nullWash: statsViz.rgba('--viz-null', 0.16),
    ref: statsViz.rgba('--viz-reference', 0.28),
    ink: '#000000',
    paper: '#ffffff'
  };
}

function boxWidth(node) {
  var w = node.clientWidth || (node.parentElement && node.parentElement.clientWidth) || 640;
  return Math.max(280, Math.round(w));
}

function fmt(x, digits) {
  return Number(x).toFixed(digits);
}

function setPressed(selector, isOn) {
  document.querySelectorAll(selector).forEach(function (btn) {
    var on = isOn(btn);
    btn.classList.toggle('is-active', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}

function showPanel(ids, active) {
  ids.forEach(function (id) {
    document.getElementById(id).hidden = id !== active;
  });
}

function bindSlider(id, onInput) {
  document.getElementById(id).addEventListener('input', onInput);
}

function watchPlots(redraw) {
  var pending = 0;
  function requestRedraw() {
    if (pending) return;
    pending = requestAnimationFrame(function () {
      pending = 0;
      redraw();
    });
  }
  if (!window.ResizeObserver) return;
  document.querySelectorAll('.plot').forEach(function (plot) {
    var last = Math.round(plot.clientWidth);
    var observer = new ResizeObserver(function () {
      var width = Math.round(plot.clientWidth);
      if (Math.abs(width - last) < 2) return;
      last = width;
      requestRedraw();
    });
    observer.observe(plot);
  });
}
