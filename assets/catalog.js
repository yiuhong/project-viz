/*
 * Catalog page. Cards come from demos.json.
 * The page opens on an introduction: a heading, a short sentence, and
 * a search field. With the search box empty and no group chosen, the
 * pane lists no cards. Search covers every demonstration and shows
 * matching cards. A subject in the file is not a step the visitor
 * has to open.
 * Desktop: the rail lists Introduction, then the groups, beside a
 * vertical Catalog bar that collapses like the Book view contents.
 * Choosing a group shows that group's heading and cards. Opening a
 * card switches the rail to that grouped demo list and loads the
 * demonstration. Introduction, at the top of that list, restores the
 * introduction.
 * Under 960px the same groups are a bar that starts closed, like the
 * Book view contents. The introduction, a search, or one group is the
 * page, and Back from a demonstration returns to it.
 * The rail paints when demos.json arrives, even if the shell is late.
 * A hung or failed fetch shows an error and Retry. The shell still
 * attaches navigation when it loads.
 */
(function () {
    var rail = document.getElementById("viz-rail");
    var mount = document.getElementById("catalog-rail");
    var browse = document.getElementById("catalog-browse");
    var menuButton = document.getElementById("catalog-menu-toggle");
    var menuWide = window.matchMedia("(min-width: 960px)");
    var menuPhone = window.matchMedia("(max-width: 640px)");
    var menuChosen = false;
    var menuOpen = false;
    var documentScroll = 0;
    var categories = [];
    var ready = false;
    var failed = false;
    var currentId = "";
    var explicit = false;
    var demoOpen = false;
    var searchTerm = "";
    var browseView = "";
    var loadToken = 0;
    var loadTimer = null;
    var loadAbort = null;
    var LOAD_LIMIT_MS = 12000;

    function el(tag, className, text) {
        var node = document.createElement(tag);
        if (className) node.className = className;
        if (text != null) node.textContent = text;
        return node;
    }

    function clear(node) {
        if (!node) return;
        while (node.firstChild) node.removeChild(node.firstChild);
    }

    function normalize(value) {
        return (value || "").toLowerCase().replace(/\s+/g, " ").trim();
    }

    function safeHref(href) {
        if (typeof href !== "string") return "";
        var value = href.trim();
        if (!value || value.length > 300) return "";
        if (/[\s\\]/.test(value)) return "";
        if (/^[a-z][a-z0-9+.-]*:/i.test(value)) return "";
        if (value.indexOf("//") === 0) return "";
        if (value.indexOf("..") !== -1) return "";
        return value;
    }

    function safeSlug(value) {
        if (typeof value !== "string") return "";
        var id = value.trim();
        if (!/^[a-z][a-z0-9-]*$/.test(id)) return "";
        return id;
    }

    function safeDomId(value, fallback) {
        if (typeof value === "string" && /^[A-Za-z][\w-]*$/.test(value)) return value;
        if (typeof fallback === "string" && /^[A-Za-z][\w-]*$/.test(fallback)) return fallback;
        return "";
    }

    function escapeText(text) {
        return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }

    function descriptionHtml(text) {
        if (text.indexOf("<") === -1) return null;
        var re = /<\/?(sub|sup|em|i|b|strong|br)\s*\/?>/gi;
        if (!re.test(text)) return null;
        re.lastIndex = 0;
        var html = "";
        var last = 0;
        var match;
        while ((match = re.exec(text))) {
            html += escapeText(text.slice(last, match.index));
            var tag = match[1].toLowerCase();
            if (tag === "br") html += "<br>";
            else if (match[0].charAt(1) === "/") html += "</" + tag + ">";
            else html += "<" + tag + ">";
            last = match.index + match[0].length;
        }
        html += escapeText(text.slice(last));
        return html;
    }

    function setDescription(node, text) {
        var html = descriptionHtml(text);
        if (html == null) node.textContent = text;
        else node.innerHTML = html;
    }

    function normalizeTag(raw) {
        if (typeof raw === "string") {
            var label = raw.trim();
            if (!label || label.length > 40) return null;
            return { label: label, draft: false };
        }
        if (!raw || typeof raw !== "object") return null;
        var text = typeof raw.label === "string" ? raw.label.trim() : "";
        if (!text || text.length > 40) return null;
        return { label: text, draft: raw.draft === true };
    }

    function normalizeDemo(raw) {
        if (!raw || typeof raw !== "object") return null;
        var title = typeof raw.title === "string" ? raw.title.trim() : "";
        var href = safeHref(raw.href);
        if (!title || !href) return null;
        var description = typeof raw.description === "string" ? raw.description : "";
        var keywords = typeof raw.keywords === "string" ? raw.keywords : "";
        var tags = Array.isArray(raw.tags) ? raw.tags.map(normalizeTag).filter(Boolean) : [];
        return { title: title, href: href, description: description, keywords: keywords, tags: tags };
    }

    function pathAnchor(title) {
        var slug = title.toLowerCase()
            .replace(/\u00d7/g, "x")
            .replace(/&/g, " and ")
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "");
        if (!slug || slug.charAt(0) < "a" || slug.charAt(0) > "z") return "";
        return "path-" + slug;
    }

    function normalizeSubcategory(raw) {
        if (!raw || typeof raw !== "object") return null;
        var title = typeof raw.title === "string" ? raw.title.trim() : "";
        if (!title) return null;
        var group = typeof raw.group === "string" ? raw.group.trim() : "";
        var demos = Array.isArray(raw.demos) ? raw.demos.map(normalizeDemo).filter(Boolean) : [];
        if (!demos.length) return null;
        return { title: title, group: group, demos: demos, anchor: "" };
    }

    function assignAnchors(list) {
        var used = {};
        list.forEach(function (category) {
            category.subcategories.forEach(function (sub) {
                var anchor = pathAnchor(sub.title);
                if (!anchor) return;
                if (used[anchor]) anchor = anchor + "-" + category.id;
                if (!anchor || used[anchor]) return;
                used[anchor] = true;
                sub.anchor = anchor;
            });
        });
    }

    function normalizeCategory(raw) {
        if (!raw || typeof raw !== "object") return null;
        var id = safeSlug(raw.id);
        var title = typeof raw.title === "string" ? raw.title.trim() : "";
        if (!id || !title) return null;
        var panel = raw.panel === "style1" || raw.panel === "style2" || raw.panel === "style3" ? raw.panel : "style2";
        var domId = safeDomId(raw.domId, id + "-category");
        var subcategories = Array.isArray(raw.subcategories) ? raw.subcategories.map(normalizeSubcategory).filter(Boolean) : [];
        if (!subcategories.length) return null;
        return { id: id, title: title, panel: panel, domId: domId, subcategories: subcategories };
    }

    function normalizeCatalog(data) {
        var list = data && Array.isArray(data.categories) ? data.categories : null;
        if (!list) throw new Error("Catalog could not be loaded.");
        var next = list.map(normalizeCategory).filter(Boolean);
        assignAnchors(next);
        return next;
    }

    function findCategory(id) {
        var i;
        for (i = 0; i < categories.length; i++) {
            if (categories[i].id === id) return categories[i];
        }
        return null;
    }

    function countLabel(n) {
        return n === 1 ? "1 demo" : n + " demos";
    }

    function categoryForHref(href) {
        if (typeof href !== "string" || !href) return "";
        var value = href.trim();
        var query = value.indexOf("?");
        if (query !== -1) value = value.slice(0, query);
        var i;
        var j;
        var k;
        for (i = 0; i < categories.length; i++) {
            var subs = categories[i].subcategories;
            for (j = 0; j < subs.length; j++) {
                var demos = subs[j].demos;
                for (k = 0; k < demos.length; k++) {
                    if (demos[k].href === value) return categories[i].id;
                }
            }
        }
        return "";
    }

    function hashToken() {
        var hash = window.location.hash.replace(/^#/, "");
        if (!hash) return "";
        try {
            hash = decodeURIComponent(hash);
        } catch (err) {}
        if (!/^[A-Za-z][\w-]*$/.test(hash)) return "";
        return hash;
    }

    function categoryForHash(hash) {
        var token = typeof hash === "string" ? hash.replace(/^#/, "") : hashToken();
        if (typeof hash === "string") {
            try {
                token = decodeURIComponent(token);
            } catch (err) {}
        }
        if (!token || !/^[A-Za-z][\w-]*$/.test(token)) return "";
        var i;
        var j;
        for (i = 0; i < categories.length; i++) {
            if (categories[i].domId === token) return categories[i].id;
            var subs = categories[i].subcategories;
            for (j = 0; j < subs.length; j++) {
                if (subs[j].anchor === token) return categories[i].id;
            }
        }
        return "";
    }

    function findGroup(token) {
        if (!token) return null;
        var i;
        var j;
        for (i = 0; i < categories.length; i++) {
            var subs = categories[i].subcategories;
            for (j = 0; j < subs.length; j++) {
                if (subs[j].anchor === token) {
                    return { category: categories[i], sub: subs[j] };
                }
            }
        }
        return null;
    }

    function activeGroupToken() {
        if (normalize(searchTerm)) return "";
        var token = hashToken();
        return findGroup(token) ? token : "";
    }

    function plainDescription(text) {
        if (descriptionHtml(text) == null) return text;
        return text.replace(/<\/?(sub|sup|em|i|b|strong|br)\s*\/?>/gi, "");
    }

    function topicHay(sub) {
        var names = [sub.title];
        if (sub.group) names.push(sub.group);
        return normalize(names.join(" "));
    }

    function demoMatches(demo, sub, term) {
        if (!term) return true;
        var visible = demo.title + plainDescription(demo.description);
        var hay = normalize(keywordText(demo) + " " + visible);
        return hay.indexOf(term) !== -1 || topicHay(sub).indexOf(term) !== -1;
    }

    var CATALOG_INTRO = "This catalog lists every interactive demonstration of statistical concepts, grouped in the order of the curriculum.";

    function stageTitle() {
        return "Introduction";
    }

    function paintStageTitle() {
        if (demoOpen) return;
        var node = document.getElementById("viz-pane-title");
        if (node) node.textContent = stageTitle();
        var empty = document.getElementById("viz-empty");
        if (empty) empty.hidden = !!(browse && !browse.hidden);
    }

    function setLeadVisible(show) {
        var lead = rail ? rail.querySelector(".page-lead") : null;
        if (lead) lead.hidden = !show;
    }

    function setLandingChrome(landing) {
        var heading = rail ? rail.querySelector("h1") : null;
        if (heading) heading.classList.toggle("visually-hidden", !landing);
        setLeadVisible(landing);
    }

    function placeBack(show, label, aria) {
        var button = document.getElementById("catalog-back");
        if (!show) {
            if (button) button.hidden = true;
            return;
        }
        if (!button) {
            button = el("button", "catalog-rail-back");
            button.id = "catalog-back";
            button.type = "button";
            if (rail) rail.insertBefore(button, rail.firstChild);
        }
        button.hidden = false;
        button.textContent = label;
        button.setAttribute("aria-label", aria || label);
    }

    function keywordText(demo) {
        var extra = demo.tags.map(function (tag) { return tag.label; }).join(" ");
        return (demo.keywords + " " + extra).trim();
    }

    function renderCard(demo, categoryId) {
        var card = el("a", "demo-card");
        card.href = demo.href;
        card.setAttribute("data-category", categoryId);
        card.setAttribute("data-keywords", keywordText(demo));
        card.appendChild(el("span", "demo-card-title", demo.title));
        var desc = el("p", "demo-card-desc");
        setDescription(desc, demo.description);
        card.appendChild(desc);
        return card;
    }

    function renderCompactLink(demo, categoryId) {
        var item = el("li");
        var link = el("a", "catalog-demo", demo.title);
        link.href = demo.href;
        link.setAttribute("data-category", categoryId);
        item.appendChild(link);
        return item;
    }

    function renderTopic(sub, category, compact) {
        var section = el("section", compact ? "catalog-topic is-compact" : "catalog-topic");
        section.setAttribute("data-topic", sub.title);
        if (sub.anchor) section.id = sub.anchor;
        var heading = el("h3", compact ? "catalog-topic-title" : null, sub.title);
        section.appendChild(heading);
        if (compact) {
            var list = el("ul", "catalog-demo-list");
            sub.demos.forEach(function (demo) {
                list.appendChild(renderCompactLink(demo, category.id));
            });
            section.appendChild(list);
            return section;
        }
        var grid = el("div", "card-grid");
        sub.demos.forEach(function (demo) {
            grid.appendChild(renderCard(demo, category.id));
        });
        section.appendChild(grid);
        return section;
    }

    function appendTopics(parent, category, compact) {
        var subs = category.subcategories;
        var index = 0;
        while (index < subs.length) {
            var sub = subs[index];
            if (!sub.group) {
                parent.appendChild(renderTopic(sub, category, compact));
                index++;
                continue;
            }
            var group = el("div", "catalog-group");
            group.setAttribute("data-topic", sub.group);
            group.appendChild(el("h3", "catalog-group-title", sub.group));
            var name = sub.group;
            while (index < subs.length && subs[index].group === name) {
                group.appendChild(renderTopic(subs[index], category, compact));
                index++;
            }
            parent.appendChild(group);
        }
    }

    function leaveGroupForSearch() {
        if (!normalize(searchTerm) || !findGroup(hashToken())) return;
        var url;
        try {
            url = new URL(window.location.href);
        } catch (err) {
            return;
        }
        url.hash = "";
        var state = history.state || { vizShell: "catalog", category: "", demo: "", pushed: false };
        history.replaceState(state, "", url);
    }

    function searchField() {
        var wrap = el("div", "search-container");
        var label = el("label", "visually-hidden", "Search the catalog");
        label.htmlFor = "searchInput";
        var input = document.createElement("input");
        input.id = "searchInput";
        input.type = "search";
        input.placeholder = "Search the catalog";
        input.value = searchTerm;
        input.setAttribute("autocomplete", "off");
        input.addEventListener("input", function () {
            searchTerm = input.value;
            leaveGroupForSearch();
            markGroups();
            paintBrowse();
        });
        wrap.appendChild(label);
        wrap.appendChild(input);
        return wrap;
    }

    function noResultsNote() {
        var note = el("p", "no-results", "No demonstrations found. Try a different keyword.");
        note.hidden = true;
        note.setAttribute("role", "status");
        return note;
    }

    function appendCatalog(parent, compact) {
        var i;
        for (i = 0; i < categories.length; i++) {
            var category = categories[i];
            if (!compact && category.domId) {
                var marker = el("div", "catalog-anchor");
                marker.id = category.domId;
                parent.appendChild(marker);
            }
            appendTopics(parent, category, compact);
        }
    }

    function markGroups() {
        if (!mount) return;
        var token = activeGroupToken();
        var groupOn = false;
        mount.querySelectorAll("a.catalog-choice").forEach(function (link) {
            if (link.classList.contains("catalog-intro-link")) return;
            var group = link.getAttribute("data-group") || "";
            var on = !!token && group === token;
            if (on) groupOn = true;
            link.classList.toggle("is-current", on);
            if (on) link.setAttribute("aria-current", "location");
            else link.removeAttribute("aria-current");
        });
        if (demoOpen) return;
        var intro = mount.querySelector("a.catalog-intro-link");
        if (!intro) return;
        intro.classList.toggle("is-current", !groupOn);
        if (!groupOn) intro.setAttribute("aria-current", "page");
        else intro.removeAttribute("aria-current");
    }

    function introLink(current) {
        var link = el("a", "catalog-choice catalog-intro-link", "Introduction");
        link.href = "catalog.html";
        if (current) {
            link.classList.add("is-current");
            link.setAttribute("aria-current", "page");
        }
        return link;
    }

    function browseHead() {
        var head = el("div", "catalog-browse-head");
        head.appendChild(el("h2", "catalog-browse-title", "Introduction"));
        head.appendChild(el("p", "catalog-browse-intro", CATALOG_INTRO));
        head.appendChild(searchField());
        return head;
    }

    function renderGroupNav() {
        clear(mount);
        placeBack(false);
        setLandingChrome(true);
        if (!categories.length) {
            mount.appendChild(el("p", "catalog-message", "The catalog could not be loaded."));
            return;
        }
        var list = el("ul", "catalog-chooser");
        list.setAttribute("aria-label", "Curriculum groups");
        var introItem = el("li");
        introItem.appendChild(introLink(!activeGroupToken()));
        list.appendChild(introItem);
        var i;
        var j;
        for (i = 0; i < categories.length; i++) {
            var subs = categories[i].subcategories;
            for (j = 0; j < subs.length; j++) {
                var sub = subs[j];
                var item = el("li");
                var link = el("a", "catalog-choice");
                var anchor = sub.anchor || "";
                link.href = anchor ? "#" + anchor : "#catalog";
                if (anchor) link.setAttribute("data-group", anchor);
                link.appendChild(el("span", "catalog-choice-title", sub.title));
                link.appendChild(el("span", "catalog-choice-count", countLabel(sub.demos.length)));
                item.appendChild(link);
                list.appendChild(item);
            }
        }
        mount.appendChild(list);
        markGroups();
    }

    function renderCompactList() {
        clear(mount);
        placeBack(false);
        setLandingChrome(false);
        mount.appendChild(introLink(false));
        var nav = el("nav", "catalog-demo-rail");
        nav.setAttribute("aria-label", "Demonstrations");
        appendCatalog(nav, true);
        mount.appendChild(nav);
    }

    function renderTopicDemos(sub, category, demos) {
        var section = el("section", "catalog-topic");
        section.setAttribute("data-topic", sub.title);
        if (sub.anchor) section.id = sub.anchor;
        section.appendChild(el("h3", null, sub.title));
        var grid = el("div", "card-grid");
        demos.forEach(function (demo) {
            grid.appendChild(renderCard(demo, category.id));
        });
        section.appendChild(grid);
        return section;
    }

    function appendTopicMatches(parent, sub, category, term) {
        var demos = [];
        var i;
        for (i = 0; i < sub.demos.length; i++) {
            if (demoMatches(sub.demos[i], sub, term)) demos.push(sub.demos[i]);
        }
        if (!demos.length) return 0;
        parent.appendChild(renderTopicDemos(sub, category, demos));
        return demos.length;
    }

    function appendMatches(parent, term) {
        var visible = 0;
        var i;
        for (i = 0; i < categories.length; i++) {
            var subs = categories[i].subcategories;
            var index = 0;
            while (index < subs.length) {
                var sub = subs[index];
                if (!sub.group) {
                    visible += appendTopicMatches(parent, sub, categories[i], term);
                    index++;
                    continue;
                }
                var name = sub.group;
                var group = el("div", "catalog-group");
                group.setAttribute("data-topic", name);
                var before = visible;
                group.appendChild(el("h3", "catalog-group-title", name));
                while (index < subs.length && subs[index].group === name) {
                    visible += appendTopicMatches(group, subs[index], categories[i], term);
                    index++;
                }
                if (visible > before) parent.appendChild(group);
            }
        }
        return visible;
    }

    function renderGroupCards(group) {
        var section = el("section", "catalog-topic");
        section.setAttribute("data-topic", group.sub.title);
        var grid = el("div", "card-grid");
        group.sub.demos.forEach(function (demo) {
            grid.appendChild(renderCard(demo, group.category.id));
        });
        section.appendChild(grid);
        return section;
    }

    function ensureBrowseChrome() {
        if (!browse || browse.querySelector("#searchInput")) return;
        clear(browse);
        browse.appendChild(browseHead());
        browse.appendChild(noResultsNote());
        var nav = el("nav", "catalog-browse-results");
        nav.setAttribute("aria-label", "Catalog");
        browse.appendChild(nav);
    }

    function paintBrowse() {
        if (!browse || demoOpen) return;
        browse.hidden = false;
        ensureBrowseChrome();
        var term = normalize(searchTerm);
        var group = term ? null : findGroup(hashToken());
        var view = group ? "group:" + group.sub.anchor : (term ? "search" : "intro");
        var title = browse.querySelector(".catalog-browse-title");
        var intro = browse.querySelector(".catalog-browse-intro");
        var note = browse.querySelector(".no-results");
        var nav = browse.querySelector(".catalog-browse-results");
        var head = browse.querySelector(".catalog-browse-head");
        if (title) title.textContent = group ? group.sub.title : "Introduction";
        if (intro) intro.hidden = !!group;
        if (head) {
            if (group && group.sub.anchor) head.id = group.sub.anchor;
            else if (!group && categories.length && categories[0].domId) head.id = categories[0].domId;
            else head.removeAttribute("id");
        }
        if (nav) {
            clear(nav);
            var count = 0;
            if (group) {
                nav.appendChild(renderGroupCards(group));
                count = group.sub.demos.length;
                nav.setAttribute("aria-label", group.sub.title);
            } else if (term) {
                count = appendMatches(nav, term);
                nav.setAttribute("aria-label", "Catalog");
            } else {
                nav.setAttribute("aria-label", "Catalog");
            }
            nav.hidden = !group && !term;
            if (note) note.hidden = !term || count !== 0;
        }
        var input = document.getElementById("searchInput");
        if (input && input.value !== searchTerm) input.value = searchTerm;
        if (view !== browseView) {
            browseView = view;
            browse.scrollTop = 0;
            if (document.body.classList.contains("is-catalog-document")) {
                window.scrollTo(0, 0);
            }
        }
    }

    function renderGrid() {
        browseView = "";
        paintBrowse();
    }

    function hideBrowse() {
        if (!browse) return;
        browse.hidden = true;
        clear(browse);
        browseView = "";
    }

    function revealHash() {
        var id = hashToken();
        if (!id) return;
        var node = document.getElementById(id);
        if (!node || !node.scrollIntoView) return;
        window.requestAnimationFrame(function () {
            if (node.isConnected) node.scrollIntoView({ block: "start" });
        });
    }

    function sync(options) {
        options = options || {};
        if (!ready || failed) return currentId;
        if (options.explicit != null) explicit = !!options.explicit;
        demoOpen = !!options.demoOpen;
        var categoryId = typeof options.category === "string" ? safeSlug(options.category) : currentId;
        if (categoryId && !findCategory(categoryId)) categoryId = "";
        if (!categoryId && categories.length) categoryId = categories[0].id;
        currentId = categoryId || "";
        document.title = "Catalog - Project Viz";
        syncDocumentMode();
        if (!categories.length) {
            renderGroupNav();
            hideBrowse();
            paintStageTitle();
            revealMenuMessage();
            return currentId;
        }
        if (demoOpen) {
            renderCompactList();
            hideBrowse();
        } else {
            renderGroupNav();
            renderGrid();
        }
        paintStageTitle();
        revealHash();
        return currentId;
    }

    /* Phone, including a landscape phone under 960px: the same split as
       Book view. The groups are a bar that starts closed. The cards are
       the page. A wide window keeps the rail beside the cards, and the
       same control tucks that column. */
    function syncDocumentMode() {
        var want = !menuWide.matches && !demoOpen;
        var had = document.body.classList.contains("is-catalog-document");
        if (had && !want) documentScroll = window.scrollY || document.documentElement.scrollTop || 0;
        document.body.classList.toggle("is-catalog-document", want);
        applyMenu();
        if (!had && want && documentScroll) {
            window.requestAnimationFrame(function () {
                window.scrollTo(0, documentScroll);
            });
        }
    }

    function applyMenu() {
        if (!rail || !menuButton) return;
        /* Same choice as Book view. A wide window starts open and a
           phone starts closed, until the visitor uses the control. */
        var open = menuChosen ? menuOpen : menuWide.matches;
        rail.classList.toggle("is-collapsed", !open);
        menuButton.setAttribute("aria-expanded", open ? "true" : "false");
        menuButton.setAttribute("aria-label", open ? "Hide catalog" : "Show catalog");
        document.body.classList.toggle("is-catalog-drawer-open", !!(demoOpen && open && menuPhone.matches));
    }

    function revealMenuMessage() {
        if (!mount || !mount.querySelector(".catalog-message")) return;
        if (!document.body.classList.contains("is-catalog-document")) return;
        menuChosen = true;
        menuOpen = true;
        applyMenu();
    }

    function syncMenuTop() {
        var topbar = document.querySelector(".viz-topbar");
        if (!topbar) return;
        var height = topbar.getBoundingClientRect().height;
        if (height > 0) document.documentElement.style.setProperty("--catalog-menu-top", height + "px");
    }

    function demoFromLocation() {
        var params;
        try {
            params = new URLSearchParams(window.location.search);
        } catch (err) {
            return "";
        }
        var raw = (params.get("demo") || "").trim();
        if (raw === "tracks/connection.html") {
            var track = safeSlug(params.get("track") || "");
            var step = (params.get("step") || "").trim();
            if (track && /^[0-9]{1,3}$/.test(step)) {
                return "tracks/connection.html?track=" + track + "&step=" + String(parseInt(step, 10));
            }
            return "";
        }
        if (!raw || raw.length > 300 || /[\s\\]/.test(raw)) return "";
        if (/^[a-z][a-z0-9+.-]*:/i.test(raw)) return "";
        if (raw.indexOf("//") === 0 || raw.indexOf("..") !== -1 || raw.charAt(0) === "/") return "";
        if (!/^[a-z0-9_./-]+\.html$/i.test(raw)) return "";
        return raw;
    }

    function viewFromLocation() {
        var demo = demoFromLocation();
        var params;
        try {
            params = new URLSearchParams(window.location.search);
        } catch (err) {
            params = new URLSearchParams();
        }
        var requested = safeSlug(params.get("category") || "");
        var fromDemo = demo ? categoryForHref(demo) : "";
        var fromHash = categoryForHash(window.location.hash);
        var category = fromDemo || (requested && findCategory(requested) ? requested : "") || fromHash || "";
        return {
            category: category,
            demoOpen: !!demo,
            explicit: !!(requested || demo || fromHash)
        };
    }

    function showLoading() {
        clear(mount);
        if (mount) {
            var status = el("p", "catalog-message", "Loading catalog…");
            status.id = "catalog-status";
            mount.appendChild(status);
        }
        hideBrowse();
        var empty = document.getElementById("viz-empty");
        if (empty) {
            empty.hidden = true;
            empty.textContent = "Select a demonstration.";
        }
    }

    function showError() {
        clear(mount);
        if (mount) {
            mount.appendChild(el("p", "catalog-message", "The catalog could not be loaded."));
            var retry = el("button", "catalog-retry", "Retry");
            retry.type = "button";
            retry.addEventListener("click", function () {
                loadCatalog();
            });
            mount.appendChild(retry);
        }
        hideBrowse();
        var empty = document.getElementById("viz-empty");
        if (empty) {
            empty.hidden = false;
            empty.textContent = "The catalog could not be loaded.";
        }
        if (!menuWide.matches) {
            document.body.classList.add("is-catalog-document");
            revealMenuMessage();
        }
    }

    function failLoad(token) {
        if (token !== loadToken || ready) return;
        if (loadTimer) window.clearTimeout(loadTimer);
        loadTimer = null;
        loadAbort = null;
        ready = true;
        failed = true;
        showError();
        try {
            document.dispatchEvent(new CustomEvent("projectviz:catalog"));
        } catch (err) {}
    }

    function reportTimeout() {
        if (ready) return;
        if (loadAbort) {
            try {
                loadAbort.abort();
            } catch (err) {}
        }
        failLoad(loadToken);
    }

    function settleCatalog(token, data) {
        if (token !== loadToken || ready) return;
        var next = normalizeCatalog(data);
        if (!next.length) throw new Error("Catalog could not be loaded.");
        if (loadTimer) window.clearTimeout(loadTimer);
        loadTimer = null;
        loadAbort = null;
        categories = next;
        failed = false;
        ready = true;
        try {
            document.dispatchEvent(new CustomEvent("projectviz:catalog"));
        } catch (err) {}
        if (!document.getElementById("catalog-status")) return;
        try {
            sync(viewFromLocation());
        } catch (err2) {
            ready = false;
            failed = false;
            throw err2;
        }
    }

    function loadCatalog() {
        var token = ++loadToken;
        if (loadAbort) {
            try {
                loadAbort.abort();
            } catch (err) {}
            loadAbort = null;
        }
        if (loadTimer) window.clearTimeout(loadTimer);
        loadTimer = null;
        ready = false;
        failed = false;
        showLoading();
        var controller = typeof AbortController === "function" ? new AbortController() : null;
        loadAbort = controller;
        loadTimer = window.setTimeout(function () {
            if (token !== loadToken || ready) return;
            reportTimeout();
        }, LOAD_LIMIT_MS);
        var catalogUrl;
        try {
            catalogUrl = new URL("demos.json", window.location.href);
            catalogUrl.search = "";
            catalogUrl.hash = "";
        } catch (err) {
            failLoad(token);
            return;
        }
        var options = controller ? { signal: controller.signal } : {};
        fetch(catalogUrl.toString(), options).then(function (response) {
            if (!response.ok) throw new Error("Catalog could not be loaded.");
            return response.json();
        }).then(function (data) {
            settleCatalog(token, data);
        }).catch(function () {
            failLoad(token);
        });
    }

    window.ProjectVizCatalog = {
        sync: sync,
        ready: function () { return ready && !failed; },
        failed: function () { return failed; },
        load: loadCatalog,
        reportTimeout: reportTimeout,
        has: function (id) { return !!findCategory(safeSlug(id)); },
        firstId: function () { return categories.length ? categories[0].id : ""; },
        currentId: function () { return currentId; },
        explicit: function () { return explicit; },
        categoryForHref: categoryForHref,
        categoryForHash: categoryForHash,
        stageTitle: stageTitle
    };

    window.addEventListener("hashchange", function () {
        if (!ready || failed) return;
        markGroups();
        if (!demoOpen) paintBrowse();
        revealHash();
    });

    document.addEventListener("click", function (event) {
        if (!event.isTrusted || event.button !== 0) return;
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        var intro = event.target && event.target.closest ? event.target.closest("a.catalog-intro-link") : null;
        if (intro && mount && mount.contains(intro)) searchTerm = "";
        var link = event.target && event.target.closest ? event.target.closest("a.catalog-choice[data-group]") : null;
        if (!link || !mount || !mount.contains(link)) return;
        var id = link.getAttribute("data-group") || "";
        if (!id || !/^[A-Za-z][\w-]*$/.test(id)) return;
        event.preventDefault();
        if (searchTerm) {
            searchTerm = "";
            var input = document.getElementById("searchInput");
            if (input) input.value = "";
        }
        var current = hashToken();
        if (current === id) {
            markGroups();
            if (!demoOpen) paintBrowse();
            revealHash();
            return;
        }
        window.location.hash = id;
    });

    syncMenuTop();
    window.addEventListener("resize", syncMenuTop);
    if (typeof ResizeObserver === "function") {
        var menuTopbar = document.querySelector(".viz-topbar");
        if (menuTopbar) new ResizeObserver(syncMenuTop).observe(menuTopbar);
    }

    if (menuButton) {
        menuButton.addEventListener("click", function () {
            menuChosen = true;
            menuOpen = menuButton.getAttribute("aria-expanded") !== "true";
            applyMenu();
        });
    }

    if (rail) {
        rail.addEventListener("click", function (event) {
            if (menuWide.matches) return;
            /* A tablet or desktop side rail stays open beside the
               demonstration. The phone overlay closes after a pick. */
            if (demoOpen && !menuPhone.matches) return;
            var link = event.target && event.target.closest ? event.target.closest("a") : null;
            if (!link || !rail.contains(link)) return;
            menuChosen = true;
            menuOpen = false;
            applyMenu();
            if (link.classList.contains("catalog-intro-link")) {
                documentScroll = 0;
                window.requestAnimationFrame(function () {
                    window.scrollTo(0, 0);
                });
            }
        });
    }

    document.addEventListener("keydown", function (event) {
        if (!event || event.key !== "Escape") return;
        if (!demoOpen || !menuPhone.matches) return;
        if (!rail || rail.classList.contains("is-collapsed")) return;
        if (document.body.classList.contains("is-expanded")
            || document.body.classList.contains("is-immersive")
            || document.fullscreenElement) return;
        event.preventDefault();
        menuChosen = true;
        menuOpen = false;
        applyMenu();
        if (menuButton) menuButton.focus();
    });

    function onMenuViewportChange() {
        if (!ready || failed) {
            document.body.classList.toggle("is-catalog-document", !menuWide.matches && !demoOpen);
            applyMenu();
            return;
        }
        syncDocumentMode();
    }

    if (menuWide.addEventListener) {
        menuWide.addEventListener("change", onMenuViewportChange);
    }
    if (menuPhone.addEventListener) {
        menuPhone.addEventListener("change", onMenuViewportChange);
    }

    try {
        if (window.localStorage.getItem("demo-library-view") === "cards") {
            window.localStorage.setItem("demo-library-view", "list");
        }
    } catch (err) {}

    loadCatalog();
})();
