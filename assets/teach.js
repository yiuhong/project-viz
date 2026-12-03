/*
 * Teach and Learn. One site-wide choice. Visibility only.
 *
 * Teach is the quieter class view: html gets class viz-teach.
 * Learn is the full page, and it is the default.
 *
 * A blocking load from <head> sets that class before the body is
 * parsed, so the long notes do not flash on.
 *   ?teach=1   Teach
 *   ?learn=1   Learn
 *   ?teach=0   Learn
 *   ?learn=0   Teach
 * The same tokens notebook.js accepts (on/off, true/false) work too.
 * When both flags are present, the later one wins.
 * The choice is stored on this origin under the key viz-teach
 * ("1" Teach, "0" Learn), so Catalog, Guided Tracks, and a
 * demonstration opened on its own share it. Another open page hears
 * the storage event and follows without a reload. This file does not
 * recompute a result, rewrite teaching text, or reset a simulation.
 *
 * The shell control is #viz-teach. On a demonstration, the same
 * Teach / Learn pair sits next to .demo-back, on one line. A page
 * that already has .demo-topbar gets the pair inside that bar.
 * A bare Back link is wrapped with the pair in .demo-teach-bar, so a
 * parent stack such as space-y cannot drop the switch below Back.
 * assets/teach.css hides that in-page control when html has viz-embedded.
 *
 * ?embed=1 is a public iframe. It is not ?embed=shell. This file adds
 * viz-embed on html before the body is parsed. That class hides the
 * back link and the site footer and tightens padding. It does not
 * hide Teach / Learn, the figure, or the controls. Embed, placed in
 * the same top bar as Teach / Learn, copies the iframe snippet and
 * the credit line. Both embed modes hide that button.
 */
(function () {
    var root = document.documentElement;
    try {
        if (new URLSearchParams(window.location.search).get("embed") === "1") {
            root.classList.add("viz-embed");
        }
    } catch (err) {}

    if (window.__vizTeachBoot) return;
    window.__vizTeachBoot = true;

    var KEY = "viz-teach";
    var teachScript = document.currentScript;
    var CREDIT_LINE = "From Project Viz: A visual library for teaching and learning statistics by Yiu Hong Ko (https://yiuhong.github.io/project-viz/). Content licensed under CC BY 4.0.";
    var catalogTitlePromise = null;

    function parseFlag(value) {
        if (value == null) return null;
        var flag = String(value).replace(/\s+/g, "").toLowerCase();
        if (flag === "1" || flag === "on" || flag === "true") return true;
        if (flag === "0" || flag === "off" || flag === "false") return false;
        return null;
    }

    function choiceFromSearch(search) {
        var params;
        try {
            params = new URLSearchParams(search);
        } catch (err) {
            return null;
        }
        var choice = null;
        params.forEach(function (value, key) {
            var flag = parseFlag(value);
            if (flag === null) return;
            if (key === "teach") choice = flag;
            else if (key === "learn") choice = !flag;
        });
        return choice;
    }

    function readStored() {
        try {
            return parseFlag(localStorage.getItem(KEY));
        } catch (err) {
            return null;
        }
    }

    function writeStored(teachOn) {
        try {
            localStorage.setItem(KEY, teachOn ? "1" : "0");
        } catch (err) {}
    }

    function teachOn() {
        return root.classList.contains("viz-teach");
    }

    function syncButtons() {
        var on = teachOn();
        var buttons = document.querySelectorAll("[data-viz-teach-choice]");
        var i, selected;
        for (i = 0; i < buttons.length; i++) {
            selected = (buttons[i].getAttribute("data-viz-teach-choice") === "teach") === on;
            buttons[i].setAttribute("aria-checked", selected ? "true" : "false");
            buttons[i].tabIndex = selected ? 0 : -1;
        }
    }

    function apply(on, persist) {
        root.classList.toggle("viz-teach", !!on);
        if (persist) writeStored(!!on);
        syncButtons();
    }

    var fromUrl = choiceFromSearch(window.location.search);
    if (fromUrl !== null) apply(fromUrl, true);
    else apply(readStored() === true, false);

    window.addEventListener("storage", function (event) {
        if (!event || event.key !== KEY) return;
        var next = parseFlag(event.newValue);
        apply(next === true, false);
    });

    function onArrows(event) {
        var forward = event.key === "ArrowRight" || event.key === "ArrowDown";
        var back = event.key === "ArrowLeft" || event.key === "ArrowUp";
        if (!forward && !back) return;
        var buttons = event.currentTarget.querySelectorAll("[data-viz-teach-choice]");
        if (!buttons.length) return;
        event.preventDefault();
        var want = teachOn() ? "teach" : "learn";
        var current = 0;
        var i;
        for (i = 0; i < buttons.length; i++) {
            if (buttons[i].getAttribute("data-viz-teach-choice") === want) current = i;
        }
        var next = forward
            ? (current + 1) % buttons.length
            : (current - 1 + buttons.length) % buttons.length;
        apply(buttons[next].getAttribute("data-viz-teach-choice") === "teach", true);
        buttons[next].focus();
    }

    function wire(button) {
        if (!button || button.getAttribute("data-viz-teach-wired") === "1") return;
        button.setAttribute("data-viz-teach-wired", "1");
        if (!button.getAttribute("role")) button.setAttribute("role", "radio");
        button.addEventListener("click", function () {
            apply(button.getAttribute("data-viz-teach-choice") === "teach", true);
        });
        var group = button.closest ? button.closest("[role='radiogroup']") : null;
        if (group && group.getAttribute("data-viz-teach-group") !== "1") {
            group.setAttribute("data-viz-teach-group", "1");
            group.addEventListener("keydown", onArrows);
        }
    }

    function makeChoice(choice, label) {
        var button = document.createElement("button");
        button.type = "button";
        button.setAttribute("role", "radio");
        button.setAttribute("data-viz-teach-choice", choice);
        button.textContent = label;
        return button;
    }

    function makeSwitch() {
        var group = document.createElement("div");
        group.className = "viz-mode-switch demo-teach";
        group.setAttribute("role", "radiogroup");
        group.setAttribute("aria-label", "Teach or Learn");
        group.appendChild(makeChoice("teach", "Teach"));
        group.appendChild(makeChoice("learn", "Learn"));
        return group;
    }

    function wireSwitch(group) {
        wire(group.querySelector("[data-viz-teach-choice='teach']"));
        wire(group.querySelector("[data-viz-teach-choice='learn']"));
    }

    /* Back and the switch share one row. A bare link is lifted into that
     * row so a sibling margin on the parent stack cannot drop the switch. */
    function pairWithBack(link) {
        var group = makeSwitch();
        var parent = link.parentNode;
        if (parent && parent.classList && parent.classList.contains("demo-topbar")) {
            link.insertAdjacentElement("afterend", group);
            wireSwitch(group);
            return;
        }
        var bar = document.createElement("div");
        bar.className = "demo-teach-bar";
        if (link.style && link.style.marginBottom) {
            bar.style.marginBottom = link.style.marginBottom;
            link.style.marginBottom = "";
        }
        parent.insertBefore(bar, link);
        bar.appendChild(link);
        bar.appendChild(group);
        wireSwitch(group);
    }

    function siteRoot() {
        if (teachScript && teachScript.src) {
            return new URL("../", new URL("./", teachScript.src));
        }
        return new URL("./", window.location.href);
    }

    function pagePath() {
        var path = window.location.pathname;
        var base;
        try {
            base = siteRoot().pathname;
        } catch (err) {
            base = "/";
        }
        if (base !== "/" && path.indexOf(base) === 0) path = path.slice(base.length);
        path = path.replace(/^\/+/, "");
        try {
            path = decodeURIComponent(path);
        } catch (err) {}
        return path;
    }

    function isDemonstration() {
        return !!(document.body
            && document.body.classList.contains("demo-page")
            && !document.body.classList.contains("connection-page"));
    }

    function findDemoTitle(data, href) {
        var categories = data && data.categories;
        if (!categories) return "";
        for (var i = 0; i < categories.length; i++) {
            var subs = categories[i] && categories[i].subcategories;
            if (!subs) continue;
            for (var j = 0; j < subs.length; j++) {
                var demos = subs[j] && subs[j].demos;
                if (!demos) continue;
                for (var k = 0; k < demos.length; k++) {
                    var demo = demos[k];
                    if (demo && demo.href === href && demo.title) {
                        return String(demo.title).trim();
                    }
                }
            }
        }
        return "";
    }

    function catalogTitle() {
        if (!catalogTitlePromise) {
            var href = pagePath();
            var url;
            try {
                url = new URL("demos.json", siteRoot()).href;
            } catch (err) {
                catalogTitlePromise = Promise.resolve("");
                return catalogTitlePromise;
            }
            catalogTitlePromise = fetch(url).then(function (response) {
                if (!response.ok) throw new Error("catalog");
                return response.json();
            }).then(function (data) {
                return findDemoTitle(data, href);
            }).catch(function () {
                return "";
            });
        }
        return catalogTitlePromise;
    }

    function creditLine() {
        var meta = window.DEMO_LIBRARY;
        if (meta && meta.credit) return String(meta.credit);
        return CREDIT_LINE;
    }

    function embedSrc() {
        var meta = window.DEMO_LIBRARY;
        var path = pagePath();
        if (meta && meta.url && path && path.indexOf("..") === -1 && path.indexOf("/") !== -1) {
            return String(meta.url).replace(/\/?$/, "/") + path.replace(/^\/+/, "") + "?embed=1";
        }
        var here = new URL(window.location.href);
        here.hash = "";
        here.search = "";
        here.searchParams.set("embed", "1");
        return here.href;
    }

    function fallbackTitle() {
        var heading = document.querySelector("h1");
        var text = heading ? heading.textContent.replace(/\s+/g, " ").trim() : "";
        if (text) return text;
        return (document.title || "Demonstration").replace(/\s+/g, " ").trim();
    }

    function embedPayload(title) {
        var safe = String(title || fallbackTitle()).replace(/"/g, "");
        var frame = '<iframe src="' + embedSrc() + '" title="' + safe
            + '" width="100%" height="720" style="border:0"></iframe>';
        return frame + "\n\n" + creditLine();
    }

    function copyViaTextarea(text) {
        var area = document.createElement("textarea");
        area.value = text;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.left = "-9999px";
        document.body.appendChild(area);
        area.select();
        var ok = false;
        try {
            ok = document.execCommand("copy");
        } catch (err) {
            ok = false;
        }
        document.body.removeChild(area);
        return ok;
    }

    function copyText(text) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            return navigator.clipboard.writeText(text).then(function () {
                return true;
            }).catch(function () {
                return copyViaTextarea(text);
            });
        }
        return Promise.resolve(copyViaTextarea(text));
    }

    function flashEmbed(button, label) {
        var home = button.getAttribute("data-label") || "Embed";
        button.textContent = label;
        window.setTimeout(function () {
            if (button.textContent === label) button.textContent = home;
        }, 1600);
    }

    function onEmbedClick(event) {
        var button = event.currentTarget;
        catalogTitle().then(function (title) {
            return copyText(embedPayload(title));
        }).then(function (ok) {
            flashEmbed(button, ok ? "Copied" : "Not copied");
        });
    }

    function placeEmbed(after) {
        if (!isDemonstration() || !after || !after.parentNode) return;
        if (document.querySelector(".demo-embed")) return;
        var button = document.createElement("button");
        button.type = "button";
        button.className = "demo-embed";
        button.textContent = "Embed";
        button.setAttribute("data-label", "Embed");
        button.setAttribute("aria-label", "Copy iframe and credit line");
        button.addEventListener("click", onEmbedClick);
        after.insertAdjacentElement("afterend", button);
        if (!root.classList.contains("viz-embed") && !root.classList.contains("viz-embedded")) {
            catalogTitle();
        }
    }

    function mountPageControl() {
        var placed = false;
        var bars = document.querySelectorAll(".demo-topbar");
        var i, bar, back, anchor;
        for (i = 0; i < bars.length; i++) {
            bar = bars[i];
            if (!bar.querySelector("[data-viz-teach-choice]")) {
                back = bar.querySelector(".demo-back");
                if (back) pairWithBack(back);
                else {
                    var group = makeSwitch();
                    bar.insertBefore(group, bar.firstChild);
                    wireSwitch(group);
                }
            }
            placed = true;
            anchor = bar.querySelector(".demo-teach");
            if (anchor) placeEmbed(anchor);
        }
        if (placed) return;
        var links = document.querySelectorAll("a.demo-back");
        for (i = 0; i < links.length; i++) {
            if (links[i].parentNode && links[i].parentNode.querySelector("[data-viz-teach-choice]")) {
                placeEmbed(links[i].parentNode.querySelector(".demo-teach"));
                continue;
            }
            pairWithBack(links[i]);
            if (links[i].parentNode) placeEmbed(links[i].parentNode.querySelector(".demo-teach"));
        }
    }

    function mount() {
        var nodes = document.querySelectorAll("[data-viz-teach-choice]");
        var i;
        for (i = 0; i < nodes.length; i++) wire(nodes[i]);
        mountPageControl();
        syncButtons();
    }

    window.ProjectVizTeach = {
        key: KEY,
        isOn: teachOn,
        set: function (on) {
            apply(!!on, true);
        }
    };

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
    else mount();
})();
