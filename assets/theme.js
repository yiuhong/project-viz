/*
 * Adaptive colour theme. One site-wide choice: Auto, Light, or Dark.
 *
 * Auto is the default. It follows prefers-color-scheme, including a
 * live OS or browser change while the page is open. Light and Dark
 * are stored on this origin under viz-theme until the visitor returns
 * to Auto. Another open page, including a demonstration iframe, hears
 * the storage event and follows without a reload.
 *
 * A blocking load from <head> sets data-theme, class dark, and
 * color-scheme before first paint, so the page does not flash the
 * wrong theme. ?theme=auto|light|dark overrides for one visit and
 * is not written to storage.
 *
 * The switcher is .viz-theme-switch. Library pages put it in
 * .viz-topbar. A demonstration opened on its own gets the same
 * control in .demo-topbar. html.viz-embedded and html.viz-embed hide
 * the in-page control, the same way Teach / Learn hides in the shell.
 */
(function () {
    var root = document.documentElement;
    if (window.__vizThemeBoot) return;
    window.__vizThemeBoot = true;

    var KEY = "viz-theme";
    var VISIT_KEY = "viz-theme-visit";
    var media = null;
    try {
        media = window.matchMedia("(prefers-color-scheme: dark)");
    } catch (err) {
        media = null;
    }

    function parseChoice(value) {
        if (value == null) return null;
        var flag = String(value).replace(/\s+/g, "").toLowerCase();
        if (flag === "auto" || flag === "light" || flag === "dark") return flag;
        return null;
    }

    function choiceFromSearch() {
        try {
            return parseChoice(new URLSearchParams(window.location.search).get("theme"));
        } catch (err) {
            return null;
        }
    }

    function readStored() {
        try {
            return parseChoice(localStorage.getItem(KEY));
        } catch (err) {
            return null;
        }
    }

    function readVisit() {
        try {
            return parseChoice(sessionStorage.getItem(VISIT_KEY));
        } catch (err) {
            return null;
        }
    }

    function writeVisit(choice) {
        try {
            if (!choice || choice === "auto") sessionStorage.removeItem(VISIT_KEY);
            else sessionStorage.setItem(VISIT_KEY, choice);
        } catch (err) {}
    }

    function storedChoice() {
        return choiceFromSearch() || readVisit() || readStored() || "auto";
    }

    function systemDark() {
        return !!(media && media.matches);
    }

    function resolve(choice) {
        if (choice === "light" || choice === "dark") return choice;
        return systemDark() ? "dark" : "light";
    }

    function apply(choice, persist) {
        choice = parseChoice(choice) || "auto";
        var theme = resolve(choice);
        root.setAttribute("data-theme-choice", choice);
        root.setAttribute("data-theme", theme);
        root.classList.toggle("dark", theme === "dark");
        root.classList.toggle("light", theme === "light");
        if (choice === "auto") root.style.colorScheme = "light dark";
        else root.style.colorScheme = theme;
        if (persist) {
            writeVisit(null);
            try {
                if (choice === "auto") localStorage.removeItem(KEY);
                else localStorage.setItem(KEY, choice);
            } catch (err) {}
        }
        syncSwitcher();
        try {
            window.dispatchEvent(new CustomEvent("vizthemechange", {
                detail: { choice: choice, theme: theme }
            }));
        } catch (err) {}
        return theme;
    }

    function currentChoice() {
        return root.getAttribute("data-theme-choice") || storedChoice();
    }

    function currentTheme() {
        return root.getAttribute("data-theme") || resolve(currentChoice());
    }

    if (choiceFromSearch()) writeVisit(choiceFromSearch());
    apply(storedChoice(), false);

    if (media) {
        var onMedia = function () {
            if (storedChoice() === "auto") apply("auto", false);
        };
        if (typeof media.addEventListener === "function") media.addEventListener("change", onMedia);
        else if (typeof media.addListener === "function") media.addListener(onMedia);
    }

    window.addEventListener("storage", function (event) {
        if (event.key === KEY || event.key === null) apply(storedChoice(), false);
    });

    function switcherMarkup() {
        return (
            '<div class="viz-theme-switch" role="group" aria-label="Colour theme">' +
            '<button type="button" data-viz-theme-choice="auto">Auto</button>' +
            '<button type="button" data-viz-theme-choice="light">Light</button>' +
            '<button type="button" data-viz-theme-choice="dark">Dark</button>' +
            "</div>"
        );
    }

    function syncSwitcher() {
        var choice = currentChoice();
        var nodes = document.querySelectorAll(".viz-theme-switch [data-viz-theme-choice]");
        for (var i = 0; i < nodes.length; i += 1) {
            var button = nodes[i];
            var on = button.getAttribute("data-viz-theme-choice") === choice;
            button.setAttribute("aria-pressed", on ? "true" : "false");
        }
    }

    function bindSwitcher(host) {
        if (!host || host.getAttribute("data-viz-theme-bound") === "1") return;
        host.setAttribute("data-viz-theme-bound", "1");
        host.addEventListener("click", function (event) {
            var button = event.target.closest("[data-viz-theme-choice]");
            if (!button || !host.contains(button)) return;
            apply(button.getAttribute("data-viz-theme-choice"), true);
        });
        syncSwitcher();
    }

    function insertSwitcher() {
        if (root.classList.contains("viz-embedded") || root.classList.contains("viz-embed")) {
            syncSwitcher();
            return;
        }
        var existing = document.querySelector(".viz-theme-switch");
        if (existing) {
            bindSwitcher(existing);
            return;
        }
        var wrap = document.createElement("div");
        wrap.innerHTML = switcherMarkup();
        var control = wrap.firstChild;
        var topbar = document.querySelector(".viz-topbar");
        if (topbar) {
            var nav = topbar.querySelector("nav") || topbar;
            nav.appendChild(control);
            bindSwitcher(control);
            return;
        }
        var demoBar = document.querySelector(".demo-topbar") || document.querySelector(".demo-teach-bar");
        if (demoBar) {
            demoBar.appendChild(control);
            bindSwitcher(control);
            return;
        }
        var back = document.querySelector(".demo-back");
        if (back && back.parentNode) {
            back.parentNode.insertBefore(control, back.nextSibling);
            bindSwitcher(control);
        }
    }

    function swapWordmark() {
        var images = document.querySelectorAll(".project-viz-wordmark img");
        var dark = currentTheme() === "dark";
        for (var i = 0; i < images.length; i += 1) {
            var img = images[i];
            var src = img.getAttribute("src") || "";
            if (dark && src.indexOf("project-viz-wordmark.svg") !== -1) {
                img.setAttribute("src", src.replace("project-viz-wordmark.svg", "project-viz-wordmark-dark.svg"));
            } else if (!dark && src.indexOf("project-viz-wordmark-dark.svg") !== -1) {
                img.setAttribute("src", src.replace("project-viz-wordmark-dark.svg", "project-viz-wordmark.svg"));
            }
        }
    }

    function onReady() {
        insertSwitcher();
        swapWordmark();
        syncSwitcher();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", onReady);
    } else {
        onReady();
    }

    window.addEventListener("vizthemechange", swapWordmark);

    window.vizTheme = {
        key: KEY,
        choice: currentChoice,
        resolved: currentTheme,
        set: function (choice) {
            return apply(choice, true);
        },
        color: function (token) {
            var name = token.charAt(0) === "-" ? token : (token.indexOf("--") === 0 ? token : "--" + token);
            return getComputedStyle(root).getPropertyValue(name).trim();
        }
    };
})();
