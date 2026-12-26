/*
 * Redraw plots after the colour theme changes.
 *
 * CSS tokens update SVG and HTML on their own. Canvas, Chart.js, D3
 * attributes, and Three.js read colours at draw time, so this file
 * asks the page to paint again. It does not resample, reset a
 * simulation, or rewrite teaching text.
 *
 * Pages keep their draw functions inside an IIFE, so a named global
 * is rare. A resize event is the usual redraw hook. Chart.js
 * instances update in place. A page may also listen for
 * vizthemechange itself.
 */
(function () {
    function updateCharts() {
        var Chart = window.Chart;
        if (!Chart) return;
        var instances = Chart.instances;
        if (!instances) return;
        if (typeof instances.forEach === "function") {
            instances.forEach(function (chart) {
                try { chart.update("none"); } catch (err) {}
            });
            return;
        }
        Object.keys(instances).forEach(function (key) {
            try { instances[key].update("none"); } catch (err) {}
        });
    }

    function redraw() {
        try {
            window.dispatchEvent(new Event("resize"));
        } catch (err) {}
        updateCharts();
        var names = [
            "vizRedraw",
            "redraw",
            "render",
            "renderAll",
            "draw",
            "drawAll",
            "drawAllCharts",
            "drawScene",
            "drawPlot",
            "updateChart",
            "updateCharts",
            "updateVisualization",
            "updateVisuals",
            "paint",
            "paintScatter"
        ];
        for (var i = 0; i < names.length; i += 1) {
            var fn = window[names[i]];
            if (typeof fn === "function") {
                try { fn(); } catch (err) {}
            }
        }
    }

    window.addEventListener("vizthemechange", function () {
        if (typeof window.requestAnimationFrame === "function") {
            window.requestAnimationFrame(redraw);
        } else {
            redraw();
        }
    });
})();
