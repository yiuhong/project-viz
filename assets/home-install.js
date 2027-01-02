/*
 * Home page install button.
 *
 * Chrome and Edge can install from beforeinstallprompt. Safari on
 * iPhone, iPad, and Mac cannot open that dialog, so the button shows
 * the Share or File instruction instead. Firefox on the desktop cannot
 * install the site, so the button stays hidden. The button also stays
 * hidden when the page is already running as the installed app.
 */
(function () {
    var deferredPrompt = window.__vizDeferredInstall || null;
    var button = null;
    var help = null;

    function ua() {
        return navigator.userAgent || "";
    }

    function isStandalone() {
        if (typeof navigator !== "undefined" && navigator.standalone === true) return true;
        try {
            return window.matchMedia("(display-mode: standalone)").matches;
        } catch (err) {
            return false;
        }
    }

    function isAppleTouch() {
        var agent = ua();
        if (/iPhone|iPad|iPod/.test(agent)) return true;
        return navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
    }

    function isMacSafari() {
        if (isAppleTouch()) return false;
        var agent = ua();
        if (!/Macintosh|Mac OS X/.test(agent)) return false;
        return /Safari/.test(agent) && !/Chrome|Chromium|CriOS|Edg|OPR|Firefox|FxiOS|Android/.test(agent);
    }

    function isFirefoxDesktop() {
        if (isAppleTouch()) return false;
        var agent = ua();
        if (!/Firefox\//.test(agent) || /Seamonkey/.test(agent)) return false;
        return !/Android|Mobile/.test(agent);
    }

    function needsManualInstall() {
        return isAppleTouch() || isMacSafari();
    }

    function helpText() {
        if (isMacSafari()) return "In Safari, choose File, then Add to Dock.";
        return "On iPhone and iPad, tap Share, then Add to Home Screen.";
    }

    function hideHelp() {
        if (!help) return;
        help.hidden = true;
        help.textContent = "";
        if (button) button.setAttribute("aria-expanded", "false");
    }

    function hideButton() {
        deferredPrompt = null;
        window.__vizDeferredInstall = null;
        hideHelp();
        if (button) button.hidden = true;
    }

    function showButton() {
        if (!button || isStandalone() || isFirefoxDesktop()) return;
        button.hidden = false;
    }

    function onPromptReady(event) {
        if (event) {
            event.preventDefault();
            deferredPrompt = event;
            window.__vizDeferredInstall = event;
        } else if (window.__vizDeferredInstall) {
            deferredPrompt = window.__vizDeferredInstall;
        }
        if (deferredPrompt && !needsManualInstall()) showButton();
    }

    function onInstallClick() {
        if (isStandalone()) {
            hideButton();
            return;
        }
        if (deferredPrompt && typeof deferredPrompt.prompt === "function") {
            deferredPrompt.prompt();
            deferredPrompt = null;
            window.__vizDeferredInstall = null;
            hideHelp();
            if (button) button.hidden = true;
            return;
        }
        if (!needsManualInstall() || !help) return;
        var open = help.hidden;
        if (open) {
            help.textContent = helpText();
            help.hidden = false;
            button.setAttribute("aria-expanded", "true");
        } else {
            hideHelp();
        }
    }

    function bind() {
        button = document.getElementById("home-install");
        help = document.getElementById("home-install-help");
        if (!button) return;

        button.hidden = true;
        hideHelp();

        if (isStandalone() || isFirefoxDesktop()) {
            hideButton();
            return;
        }

        button.addEventListener("click", onInstallClick);

        if (needsManualInstall()) {
            button.setAttribute("aria-expanded", "false");
            button.setAttribute("aria-controls", "home-install-help");
            showButton();
            return;
        }

        if (deferredPrompt || window.__vizDeferredInstall) onPromptReady(null);
    }

    window.addEventListener("beforeinstallprompt", onPromptReady);
    window.addEventListener("appinstalled", hideButton);
    window.addEventListener("viz-installavailable", function () {
        onPromptReady(null);
    });

    try {
        var standaloneQuery = window.matchMedia("(display-mode: standalone)");
        var onDisplayMode = function () {
            if (isStandalone()) hideButton();
        };
        if (standaloneQuery.addEventListener) standaloneQuery.addEventListener("change", onDisplayMode);
        else if (standaloneQuery.addListener) standaloneQuery.addListener(onDisplayMode);
    } catch (err) {}

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", bind);
    } else {
        bind();
    }
})();
