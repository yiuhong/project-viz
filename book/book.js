/*
 * Book view. The introduction and each chapter scroll. A still opens
 * its demonstration in the figure, and Exit returns to the still.
 * Fullscreen covers the screen. This file does not turn pages. The
 * side menu is the table of contents, and it stays under the top bar
 * while the page scrolls.
 * Introduction is the first entry. Suggested answers is the last.
 * A page expands only the open chapter, or the open back-matter page.
 */
(function () {
    var BOOK_CONTENTS = [
        {
            file: "index.html",
            id: "introduction",
            title: "Introduction",
            sections: []
        },
        {
            file: "chapter-1.html",
            id: "describing-data",
            title: "Chapter 1 – Describing data",
            sections: [
                {
                    id: "center-and-spread",
                    title: "Center and spread",
                    items: [
                        ["demo", "demo-mean-mode-median-dot-plot", "Mean, Median, and Mode"],
                        ["demo", "demo-moments-as-averages", "Moments"],
                        ["demo", "demo-bessels-correction-simulation", "Bessel’s Correction"],
                        ["selftest", "self-test-center-and-spread", "Self-test: Center and spread"]
                    ]
                },
                {
                    id: "shape-and-pictures",
                    title: "Shape and pictures",
                    items: [
                        ["demo", "demo-skewed-distribution", "Skewed Distribution"],
                        ["demo", "demo-boxplot-histogram", "Boxplot and Histogram"],
                        ["demo", "demo-boxplot-outliers", "Boxplot and Outliers"],
                        ["demo", "demo-kde-plots", "Kernel Density Estimate (KDE)"],
                        ["selftest", "self-test-shape-and-pictures", "Self-test: Shape and pictures"]
                    ]
                },
                {
                    id: "same-summaries-different-graphs",
                    title: "Same summaries, different graphs",
                    items: [
                        ["demo", "demo-q-q-plot", "Q–Q Plot"],
                        ["demo", "demo-limitations-of-summary-statistics", "Limitations of summary statistics"],
                        ["selftest", "self-test-same-summaries-different-graphs", "Self-test: Same summaries, different graphs"]
                    ]
                }
            ],
            references: "references"
        },
        {
            file: "chapter-2.html",
            id: "probability-and-sampling",
            title: "Chapter 2 – Probability & sampling",
            sections: [
                {
                    id: "from-process-to-distribution",
                    title: "From process to distribution",
                    items: [
                        ["demo", "demo-stats-conceptual-hierarchy", "The 5-Level Conceptual Hierarchy of Statistics"],
                        ["demo", "demo-building-normal-distribution", "Building the Normal Distribution"],
                        ["demo", "demo-probability-distributions-map", "Probability Distributions Map"],
                        ["selftest", "self-test-from-process-to-distribution", "Self-test: From process to distribution"]
                    ]
                },
                {
                    id: "counts-arrivals-and-the-board",
                    title: "Counts, arrivals, and the board",
                    items: [
                        ["demo", "demo-binomial-bernoulli", "Binomial Distribution & Bernoulli Process"],
                        ["demo", "demo-poisson-point-process", "Poisson Distribution & Poisson Point Process"],
                        ["demo", "demo-galton-board", "Galton Board"],
                        ["selftest", "self-test-counts-arrivals-and-the-board", "Self-test: Counts, arrivals, and the board"]
                    ]
                },
                {
                    id: "sampling-distributions-and-intervals",
                    title: "Sampling distributions and intervals",
                    items: [
                        ["demo", "demo-central-limit-theorem", "Central Limit Theorem (CLT)"],
                        ["demo", "demo-horowitz-1974-simulation-CLT", "Horowitz (1974) CLT Simulation"],
                        ["demo", "demo-chi-square-distribution", "Chi-Square Distribution"],
                        ["demo", "demo-target-analogy-confidence-intervals", "Target Analogy of Confidence Intervals"],
                        ["selftest", "self-test-sampling-distributions-and-intervals", "Self-test: Sampling distributions and intervals"]
                    ]
                },
                {
                    id: "from-chi-square-to-goodness-of-fit",
                    title: "From chi-square to goodness-of-fit",
                    items: [
                        ["demo", "demo-chi-square-distribution-2", "Chi-Square Distribution, Recalled"],
                        ["demo", "demo-chi-square-squared-distance", "Chi-Square as Squared Distance"],
                        ["demo", "demo-binomial-counts-to-chi-square", "From Binomial Counts to Chi-Square"],
                        ["demo", "demo-chi-square-goodness-of-fit", "Pearson’s χ² Goodness-of-Fit"],
                        ["demo", "demo-chi-square-independence-2x2", "χ² Roulette: Goodness-of-Fit vs Independence"],
                        ["selftest", "self-test-from-chi-square-to-goodness-of-fit", "Self-test: From chi-square to goodness-of-fit"]
                    ]
                },
                {
                    id: "kolmogorov-smirnov",
                    title: "Kolmogorov–Smirnov",
                    items: [
                        ["demo", "demo-kolmogorov-smirnov", "Kolmogorov–Smirnov Test"],
                        ["demo", "demo-null-distribution-of-d", "The Null Distribution of D"],
                        ["demo", "demo-kolmogorov-smirnov-power-and-pitfalls", "Kolmogorov–Smirnov: Power and Pitfalls"],
                        ["demo", "demo-kolmogorov-smirnov-vs-shapiro-wilk-and-chi-square", "Kolmogorov–Smirnov vs Shapiro–Wilk and χ²"],
                        ["selftest", "self-test-kolmogorov-smirnov", "Self-test: Kolmogorov–Smirnov"]
                    ]
                }
            ],
            references: "references"
        },
        {
            file: "chapter-3.html",
            id: "comparing-means",
            title: "Chapter 3 – Comparing means",
            sections: [
                {
                    id: "t-test",
                    title: "t-test",
                    items: [
                        ["demo", "demo-z-distribution-vs-t-distribution", "z-Distribution vs t-Distribution"],
                        ["demo", "demo-independent-t-test-simulation", "Independent Samples t-Test"],
                        ["demo", "demo-paired-t-test-simulation", "Paired Sample t-Test"],
                        ["selftest", "self-test-t-test", "Self-test: t-test"]
                    ]
                },
                {
                    id: "statistical-power",
                    title: "Statistical power",
                    items: [
                        ["demo", "demo-statistical-power", "Statistical Power"],
                        ["demo", "demo-power-curve", "Power Curve"],
                        ["selftest", "self-test-statistical-power", "Self-test: Statistical power"]
                    ]
                },
                {
                    id: "anova",
                    title: "ANOVA",
                    items: [
                        ["demo", "demo-t-test-to-anova", "From t-Test to ANOVA"],
                        ["demo", "demo-paired-t-to-rm-anova", "From Paired t-Test to RM-ANOVA"],
                        ["demo", "demo-partitioning-sum-of-squares-anova", "Partitioning Sum of Squares in 1-Way, 2-Way, and 3-Way ANOVA"],
                        ["demo", "demo-two-way-anova", "Two-Way ANOVA"],
                        ["demo", "demo-mixed-anova-2x2", "2×2 Mixed ANOVA"],
                        ["demo", "demo-geometric-anova-regression", "Geometric ANOVA Regression"],
                        ["demo", "demo-anova-assumptions", "ANOVA Assumptions"],
                        ["selftest", "self-test-anova", "Self-test: ANOVA"]
                    ]
                }
            ],
            references: "references"
        },
        {
            file: "chapter-4.html",
            id: "association",
            title: "Chapter 4 – Association",
            sections: [
                {
                    id: "association",
                    title: "Association",
                    items: [
                        ["demo", "demo-covariance-and-correlation", "Covariance and Correlation"],
                        ["demo", "demo-ols-simple-linear-regression", "Ordinary Least Squares (OLS)"],
                        ["demo", "demo-multiple-regression-sst-ssm-sse", "Multiple Regression"],
                        ["demo", "demo-multiple-regression-anova-equivalence", "Multiple Regression and ANOVA Equivalence"],
                        ["demo", "demo-variance-explained", "Variance Explained"],
                        ["demo", "demo-additivity-of-variance", "Additivity of Variance & SS"],
                        ["selftest", "self-test-association", "Self-test: Association"]
                    ]
                }
            ],
            references: "references"
        }
    ];

    /* Back matter is not a chapter, so it is not numbered 5.1.
       A later chapter’s answers are another entry in chapters. */
    var BOOK_BACK = [
        {
            file: "suggested-answers.html",
            id: "suggested-answers",
            title: "Suggested answers",
            chapters: [
                {
                    id: "answers-chapter-1",
                    title: "Chapter 1 – Describing data",
                    sections: [
                        ["answers-1-1", "1.1 Center and spread"],
                        ["answers-1-2", "1.2 Shape and pictures"],
                        ["answers-1-3", "1.3 Same summaries, different graphs"]
                    ]
                },
                {
                    id: "answers-chapter-2",
                    title: "Chapter 2 – Probability & sampling",
                    sections: [
                        ["answers-2-1", "2.1 From process to distribution"],
                        ["answers-2-2", "2.2 Counts, arrivals, and the board"],
                        ["answers-2-3", "2.3 Sampling distributions and intervals"],
                        ["answers-2-4", "2.4 From chi-square to goodness-of-fit"],
                        ["answers-2-5", "2.5 Kolmogorov–Smirnov"]
                    ]
                },
                {
                    id: "answers-chapter-3",
                    title: "Chapter 3 – Comparing means",
                    sections: [
                        ["answers-3-1", "3.1 t-test"],
                        ["answers-3-2", "3.2 Statistical power"],
                        ["answers-3-3", "3.3 ANOVA"]
                    ]
                },
                {
                    id: "answers-chapter-4",
                    title: "Chapter 4 – Association",
                    sections: [
                        ["answers-4-1", "4.1 Association"]
                    ]
                }
            ]
        }
    ];

    function chapterFile() {
        var path = window.location.pathname || "";
        var slash = path.lastIndexOf("/");
        var name = slash >= 0 ? path.slice(slash + 1) : path;
        /* book/ and book/index.html are the introduction. */
        if (!name || name === "index.html") return "index.html";
        return name;
    }

    function itemHref(file, id, onThisPage) {
        var hash = "#" + id;
        return onThisPage ? hash : file + hash;
    }

    /* The chapter number is the one already in the chapter title.
       The second number is that section's place in the chapter.
       The third number is that item's place in the section.
       One section label is used for the contents link and the matching h2.
       One item label is used for the contents link and the matching
       demonstration heading or self-test name. */
    function chapterNumber(chapter, chapterIndex) {
        var match = /^Chapter (\d+)/.exec(chapter.title || "");
        if (match) return match[1];
        return String(chapterIndex + 1);
    }

    function sectionNumber(chapter, chapterIndex, sectionIndex) {
        return chapterNumber(chapter, chapterIndex) + "." + (sectionIndex + 1);
    }

    function sectionLabel(chapter, chapterIndex, sectionIndex) {
        var section = chapter.sections[sectionIndex];
        return sectionNumber(chapter, chapterIndex, sectionIndex) + " " + section.title;
    }

    function itemNumber(chapter, chapterIndex, sectionIndex, itemIndex) {
        return sectionNumber(chapter, chapterIndex, sectionIndex) + "." + (itemIndex + 1);
    }

    function itemLabel(chapter, chapterIndex, sectionIndex, itemIndex) {
        var item = chapter.sections[sectionIndex].items[itemIndex];
        return itemNumber(chapter, chapterIndex, sectionIndex, itemIndex) + " " + item[2];
    }

    /* The number stays at the same start as a demonstration number.
       The bookmark follows the word Self-test, then the colon and title.
       The in-page self-test row is a different control and is not built here. */
    function appendSelfTestLabel(link, label) {
        var mark = document.createElement("span");
        mark.className = "book-selftest-mark";
        mark.setAttribute("aria-hidden", "true");
        mark.textContent = "🔖";
        var row = document.createElement("span");
        row.className = "book-selftest-menu-label";
        var word = "Self-test";
        var at = label.indexOf(word + ":");
        if (at === -1) {
            row.appendChild(document.createTextNode(label));
            link.appendChild(row);
            return;
        }
        row.appendChild(document.createTextNode(label.slice(0, at + word.length) + " "));
        row.appendChild(mark);
        row.appendChild(document.createTextNode(label.slice(at + word.length)));
        link.appendChild(row);
    }

    /* The section heading is the h2 whose words match the contents
       title. Chapter 4 keeps "Chapter learning goals" in the same
       section, so the first h2 is not always the section. */
    function sectionHeading(section) {
        var root = document.getElementById(section.id);
        if (!root) return null;
        var headings = root.getElementsByTagName("h2");
        var i;
        for (i = 0; i < headings.length; i++) {
            if (headings[i].textContent === section.title) return headings[i];
        }
        return null;
    }

    function numberSectionHeadings() {
        BOOK_CONTENTS.forEach(function (chapter, chapterIndex) {
            chapter.sections.forEach(function (section, sectionIndex) {
                var heading = sectionHeading(section);
                if (!heading) return;
                heading.textContent = sectionLabel(chapter, chapterIndex, sectionIndex);
            });
        });
    }

    /* The id picks the node, because two demonstrations can share a
       title. The words are set only when they still match that title,
       so a still, a subhead, or another heading stays as written. */
    function itemLabelNode(item) {
        var root = document.getElementById(item[1]);
        if (!root) return null;
        var node = null;
        if (item[0] === "selftest") {
            if (root.tagName !== "A" || !root.classList.contains("book-selftest")) return null;
            var names = root.getElementsByClassName("book-selftest-name");
            if (names.length) node = names[0];
        } else {
            if (root.tagName !== "SECTION" || !root.classList.contains("book-demo")) return null;
            var headings = root.getElementsByTagName("h3");
            var i;
            for (i = 0; i < headings.length; i++) {
                if (headings[i].textContent === item[2]) {
                    node = headings[i];
                    break;
                }
            }
        }
        if (!node || node.textContent !== item[2]) return null;
        return node;
    }

    function numberItemLabels() {
        BOOK_CONTENTS.forEach(function (chapter, chapterIndex) {
            chapter.sections.forEach(function (section, sectionIndex) {
                section.items.forEach(function (item, itemIndex) {
                    var node = itemLabelNode(item);
                    if (!node) return;
                    node.textContent = itemLabel(chapter, chapterIndex, sectionIndex, itemIndex);
                });
            });
        });
    }

    function renderContents(panel) {
        var here = chapterFile();
        panel.textContent = "";
        BOOK_CONTENTS.forEach(function (chapter, chapterIndex) {
            var onThisPage = chapter.file === here;
            var block = document.createElement("div");
            block.className = "book-toc-chapter" + (onThisPage ? " is-current" : "");
            var heading = document.createElement("p");
            heading.className = "book-menu-chapter";
            var chapterLink = document.createElement("a");
            chapterLink.href = itemHref(chapter.file, chapter.id, onThisPage);
            chapterLink.textContent = chapter.title;
            if (onThisPage) chapterLink.setAttribute("aria-current", "page");
            heading.appendChild(chapterLink);
            block.appendChild(heading);
            if (!onThisPage) {
                panel.appendChild(block);
                return;
            }
            chapter.sections.forEach(function (section, sectionIndex) {
                var sectionLink = document.createElement("a");
                sectionLink.className = "book-section-link";
                sectionLink.href = itemHref(chapter.file, section.id, onThisPage);
                sectionLink.textContent = sectionLabel(chapter, chapterIndex, sectionIndex);
                block.appendChild(sectionLink);
                var list = document.createElement("ul");
                section.items.forEach(function (item, itemIndex) {
                    var li = document.createElement("li");
                    var link = document.createElement("a");
                    var kind = item[0];
                    var label = itemLabel(chapter, chapterIndex, sectionIndex, itemIndex);
                    link.className = kind === "selftest" ? "book-selftest-link" : "book-demo-link";
                    link.href = itemHref(chapter.file, item[1], onThisPage);
                    if (kind === "selftest") appendSelfTestLabel(link, label);
                    else link.textContent = label;
                    li.appendChild(link);
                    list.appendChild(li);
                });
                block.appendChild(list);
            });
            if (chapter.references) {
                var refLink = document.createElement("a");
                refLink.className = "book-section-link";
                refLink.href = itemHref(chapter.file, chapter.references, true);
                refLink.textContent = "References";
                block.appendChild(refLink);
            }
            panel.appendChild(block);
        });
        BOOK_BACK.forEach(function (entry) {
            var onThisPage = entry.file === here;
            var block = document.createElement("div");
            block.className = "book-toc-chapter" + (onThisPage ? " is-current" : "");
            var heading = document.createElement("p");
            heading.className = "book-menu-chapter";
            var link = document.createElement("a");
            link.href = itemHref(entry.file, entry.id, onThisPage);
            link.textContent = entry.title;
            if (onThisPage) link.setAttribute("aria-current", "page");
            heading.appendChild(link);
            block.appendChild(heading);
            if (onThisPage) {
                entry.chapters.forEach(function (chapter) {
                    var chapterLink = document.createElement("a");
                    chapterLink.className = "book-section-link";
                    chapterLink.href = itemHref(entry.file, chapter.id, true);
                    chapterLink.textContent = chapter.title;
                    block.appendChild(chapterLink);
                    var list = document.createElement("ul");
                    chapter.sections.forEach(function (section) {
                        var li = document.createElement("li");
                        var sectionLink = document.createElement("a");
                        sectionLink.className = "book-back-section";
                        sectionLink.href = itemHref(entry.file, section[0], true);
                        sectionLink.textContent = section[1];
                        li.appendChild(sectionLink);
                        list.appendChild(li);
                    });
                    block.appendChild(list);
                });
            }
            panel.appendChild(block);
        });
        var download = document.createElement("p");
        download.className = "book-menu-download";
        var downloadLink = document.createElement("a");
        downloadLink.href = "visual-demonstrations.pdf";
        downloadLink.className = "book-pdf-link";
        downloadLink.appendChild(pdfFileIcon());
        downloadLink.appendChild(document.createTextNode("Download PDF"));
        download.appendChild(downloadLink);
        panel.appendChild(download);
    }

    /* A document with a folded corner and a PDF mark. The mark is
       decorative. The words on the link stay the accessible name.
       currentColor follows the row, including the black hover fill. */
    function pdfFileIcon() {
        var ns = "http://www.w3.org/2000/svg";
        var svg = document.createElementNS(ns, "svg");
        svg.setAttribute("class", "book-pdf-icon");
        svg.setAttribute("viewBox", "0 0 22 24");
        svg.setAttribute("width", "18");
        svg.setAttribute("height", "20");
        svg.setAttribute("aria-hidden", "true");
        svg.setAttribute("focusable", "false");
        function addPath(d, filled) {
            var node = document.createElementNS(ns, "path");
            node.setAttribute("d", d);
            if (filled) {
                node.setAttribute("fill", "currentColor");
                node.setAttribute("fill-rule", "evenodd");
            } else {
                node.setAttribute("fill", "none");
                node.setAttribute("stroke", "currentColor");
                node.setAttribute("stroke-width", "1.35");
                node.setAttribute("stroke-linejoin", "round");
            }
            svg.appendChild(node);
        }
        addPath("M2.2 1.6h10.2l6.4 6.4V22.4H2.2z", false);
        addPath("M12.4 1.6v6.4h6.4", false);
        addPath("M3.5 12.2h2.7c1.55 0 2.35.7 2.35 1.95 0 1.25-.8 1.95-2.35 1.95H4.6V20.2H3.5V12.2zm1.1.95v2.05h1.4c.85 0 1.25-.35 1.25-1.02 0-.68-.4-1.03-1.25-1.03H4.6z", true);
        addPath("M9.3 12.2h2.35c2.05 0 3.15 1.25 3.15 4s-1.1 4-3.15 4H9.3V12.2zm1.1 1v6h1.15c1.35 0 2.05-.85 2.05-3s-.7-3-2.05-3h-1.15z", true);
        addPath("M15.5 12.2h3.15v1h-2.05v1.55h1.85v.95h-1.85V20.2h-1.1V12.2z", true);
        return svg;
    }

    /* The footer link is in the page. The contents link is built above.
       Both use this icon. The address and the click stay as written. */
    function mountFooterPdf() {
        var links = document.querySelectorAll('#footer a[href="visual-demonstrations.pdf"]');
        Array.prototype.forEach.call(links, function (link) {
            link.classList.add("book-pdf-link");
            if (link.querySelector(".book-pdf-icon")) return;
            link.insertBefore(pdfFileIcon(), link.firstChild);
        });
    }

    var contentsPanel = document.getElementById("book-menu-panel");
    if (contentsPanel) renderContents(contentsPanel);

    /* The top bar wraps on a narrow phone and grows with the notebook
       ruler. The contents bar sticks just under that measured height. */
    function syncMenuTop() {
        var topbar = document.querySelector(".viz-topbar");
        if (!topbar) return;
        var height = topbar.getBoundingClientRect().height;
        if (height > 0) document.documentElement.style.setProperty("--book-menu-top", height + "px");
    }

    syncMenuTop();
    window.addEventListener("resize", syncMenuTop);
    if (typeof ResizeObserver === "function") {
        var menuTopbar = document.querySelector(".viz-topbar");
        if (menuTopbar) new ResizeObserver(syncMenuTop).observe(menuTopbar);
    }

    function boot() {
        /* book.js is above the article, so the headings exist only
           after the document has loaded. The footer is below this
           script, so the PDF icon is added here too. */
        mountFooterPdf();
        numberSectionHeadings();
        numberItemLabels();
        var menu = document.querySelector(".book-menu");
        var menuButton = document.getElementById("book-menu-toggle");
        var menuPanel = document.getElementById("book-menu-panel");
        var menuShell = document.querySelector(".book-shell");
        var menuWide = window.matchMedia("(min-width: 960px)");
        var menuChosen = false;

        function setMenu(open) {
            if (!menu || !menuButton) return;
            menu.classList.toggle("is-collapsed", !open);
            if (menuShell) menuShell.classList.toggle("is-menu-collapsed", !open);
            menuButton.setAttribute("aria-expanded", open ? "true" : "false");
            menuButton.setAttribute("aria-label", open ? "Hide table of contents" : "Show table of contents");
            if (open) window.requestAnimationFrame(revealCurrentChapter);
        }

        function revealCurrentChapter() {
            if (!menuPanel || !menu || !menuWide.matches || menu.classList.contains("is-collapsed")) return;
            var current = menuPanel.querySelector(".book-toc-chapter.is-current");
            if (!current) return;
            var panelRect = menuPanel.getBoundingClientRect();
            var chapterRect = current.getBoundingClientRect();
            if (chapterRect.top >= panelRect.top && chapterRect.top <= panelRect.bottom - 48) return;
            menuPanel.scrollTop += chapterRect.top - panelRect.top;
        }

        if (menuButton) {
            setMenu(menuWide.matches);
            menuButton.addEventListener("click", function () {
                menuChosen = true;
                setMenu(menuButton.getAttribute("aria-expanded") !== "true");
            });
            if (typeof menuWide.addEventListener === "function") {
                menuWide.addEventListener("change", function () {
                    if (!menuChosen) setMenu(menuWide.matches);
                });
            }
            menu.addEventListener("click", function (event) {
                var link = event.target.closest && event.target.closest("a[href^='#']");
                if (!link || menuWide.matches) return;
                setMenu(false);
            });
        }

        /* Section, demonstration, and self-test anchors, in reading
           order. A self-test is a short row at the end of its section,
           with the next section immediately after it. It has a contents
           link, but it is not a data-book-section block. */
        var sections = Array.prototype.filter.call(
            document.querySelectorAll(".book-doc [data-book-section], .book-doc a.book-selftest"),
            function (node) { return node.id; }
        );
        if (menu && sections.length) {
            var links = {};
            Array.prototype.forEach.call(menu.querySelectorAll("a[href^='#']"), function (link) {
                if (link.getAttribute("aria-current") === "page") return;
                links[link.getAttribute("href").slice(1)] = link;
            });
            var currentId = "";
            function mark(id) {
                if (id === currentId) return;
                currentId = id || "";
                Object.keys(links).forEach(function (key) {
                    var link = links[key];
                    if (!link || link.getAttribute("aria-current") === "page") return;
                    if (key === id) link.setAttribute("aria-current", "true");
                    else link.removeAttribute("aria-current");
                });
            }

            /* Wide chapters scroll inside the shell, under the top bar.
               A phone scrolls the window, and the contents bar is sticky,
               so a hash rest is the target's scroll-margin. The reading
               line sits just below that rest. The current row is the
               last heading or self-test that has reached the line.
               A ratio observer on the old 20–40% band let the tall next
               section win, because a self-test is only one row. */
            function scrollportTop() {
                if (!menuShell) return 0;
                var oy = window.getComputedStyle(menuShell).overflowY;
                if (oy === "auto" || oy === "scroll" || oy === "overlay") {
                    return menuShell.getBoundingClientRect().top;
                }
                return 0;
            }

            function scrollMargin() {
                var sample = document.querySelector(".book-doc a.book-selftest") || sections[0];
                if (!sample) return 16;
                var parsed = parseFloat(window.getComputedStyle(sample).scrollMarginTop);
                return parsed || 0;
            }

            function readingLine() {
                return scrollportTop() + scrollMargin() + 24;
            }

            function currentByPosition() {
                var line = readingLine();
                var id = "";
                var i;
                for (i = 0; i < sections.length; i++) {
                    if (sections[i].getBoundingClientRect().top <= line) id = sections[i].id;
                }
                return id;
            }

            function hashTargetId() {
                var raw = window.location.hash || "";
                if (raw.charAt(0) === "#") raw = raw.slice(1);
                if (!raw) return "";
                try {
                    raw = decodeURIComponent(raw);
                } catch (err) {}
                return raw;
            }

            function scrollportBottom() {
                if (!menuShell) return window.innerHeight || 0;
                var oy = window.getComputedStyle(menuShell).overflowY;
                if (oy === "auto" || oy === "scroll" || oy === "overlay") {
                    return menuShell.getBoundingClientRect().bottom;
                }
                return window.innerHeight || 0;
            }

            function atScrollEnd() {
                var root = menuShell;
                var oy = root ? window.getComputedStyle(root).overflowY : "";
                var scrollTop;
                var view;
                var height;
                if (root && (oy === "auto" || oy === "scroll" || oy === "overlay")) {
                    scrollTop = root.scrollTop;
                    view = root.clientHeight;
                    height = root.scrollHeight;
                } else {
                    root = document.scrollingElement || document.documentElement;
                    scrollTop = root.scrollTop;
                    view = window.innerHeight || root.clientHeight;
                    height = root.scrollHeight;
                }
                return scrollTop + view >= height - 32;
            }

            function sectionIndex(id) {
                var i;
                for (i = 0; i < sections.length; i++) {
                    if (sections[i].id === id) return i;
                }
                return -1;
            }

            function sync() {
                var id = currentByPosition();
                var hash = hashTargetId();
                var hashed = hash && document.getElementById(hash);
                if (hashed && links[hash]) {
                    var top = hashed.getBoundingClientRect().top;
                    var rest = scrollportTop() + scrollMargin();
                    var earlier = !id || sectionIndex(id) <= sectionIndex(hash);
                    /* A jump parks the target on the rest line. A short
                       self-test can sit there while the next section is
                       already above the reading line. Near the end of a
                       chapter the page stops before that rest line, so
                       the same jump leaves the self-test in view and the
                       previous demonstration above the line. Keep the
                       jumped row in both cases until the reader moves on. */
                    if (Math.abs(top - rest) <= 12) id = hash;
                    else if (earlier && top > readingLine() && top < scrollportBottom() && atScrollEnd()) id = hash;
                }
                mark(id);
            }

            var syncScheduled = false;
            function scheduleSync() {
                if (syncScheduled) return;
                syncScheduled = true;
                window.requestAnimationFrame(function () {
                    syncScheduled = false;
                    sync();
                });
            }

            menu.addEventListener("click", function (event) {
                var link = event.target.closest && event.target.closest("a[href^='#']");
                if (!link) return;
                var id = link.getAttribute("href").slice(1);
                if (!links[id]) return;
                mark(id);
                scheduleSync();
            });

            window.addEventListener("hashchange", scheduleSync);
            window.addEventListener("scroll", function (event) {
                var target = event.target;
                if (target && target.nodeType === 1 && target.closest && target.closest(".book-menu")) return;
                scheduleSync();
            }, true);
            window.addEventListener("resize", scheduleSync);
            if (typeof ResizeObserver === "function") {
                var doc = document.querySelector(".book-doc");
                if (doc) new ResizeObserver(scheduleSync).observe(doc);
            }
            scheduleSync();
            window.addEventListener("load", scheduleSync);
        }

        function activeFullscreen() {
            return document.fullscreenElement
                || document.webkitFullscreenElement
                || document.webkitCurrentFullScreenElement
                || document.mozFullScreenElement
                || document.msFullscreenElement
                || null;
        }

        function requestFullscreen(el) {
            var names = ["requestFullscreen", "webkitRequestFullscreen", "webkitRequestFullScreen", "mozRequestFullScreen", "msRequestFullscreen"];
            var i;
            for (i = 0; i < names.length; i++) {
                if (typeof el[names[i]] !== "function") continue;
                try {
                    var result = el[names[i]]();
                    return result && typeof result.then === "function" ? result : Promise.resolve();
                } catch (err) {}
            }
            return Promise.reject(new Error("fullscreen-unavailable"));
        }

        function exitFullscreen() {
            var names = ["exitFullscreen", "webkitExitFullscreen", "webkitCancelFullScreen", "mozCancelFullScreen", "msExitFullscreen"];
            var i;
            for (i = 0; i < names.length; i++) {
                if (typeof document[names[i]] !== "function") continue;
                try {
                    var result = document[names[i]]();
                    return result && typeof result.then === "function" ? result : Promise.resolve();
                } catch (err) {}
            }
            return Promise.resolve();
        }

        /* Scroll position before an in-page fullscreen, so Exit can put the
           reader back in the chapter. A phone often ignores overflow:hidden
           unless the body is fixed. */
        var savedScroll = 0;
        var scrollLocked = false;

        function lockScroll() {
            if (scrollLocked) return;
            savedScroll = window.scrollY || document.documentElement.scrollTop || 0;
            scrollLocked = true;
            document.body.style.position = "fixed";
            document.body.style.top = "-" + savedScroll + "px";
            document.body.style.left = "0";
            document.body.style.right = "0";
            document.body.style.width = "100%";
        }

        /* The place to put back after Back. The browser restores the scroll
           it stored for the previous history entry, which is not this place
           once the reader has moved down the chapter.
           That restore is only for the traversal that closes the
           demonstration. A later contents link also updates the session
           history. Leaving the saved place armed pulls that jump back to
           where the demonstration was opened, so the menu looks dead. */
        var restoreY = null;
        var restoreArmed = false;
        var restoreHash = "";
        var restoreSerial = 0;

        function putBack() {
            if (restoreY == null) return;
            window.scrollTo(0, restoreY);
        }

        function settleRestore() {
            if (!restoreArmed) return;
            var serial = restoreSerial;
            function go() {
                if (!restoreArmed || serial !== restoreSerial) return;
                putBack();
            }
            go();
            window.requestAnimationFrame(function () {
                go();
                window.setTimeout(function () {
                    if (!restoreArmed || serial !== restoreSerial) return;
                    putBack();
                    restoreArmed = false;
                    restoreY = null;
                }, 0);
            });
        }

        function cancelRestore() {
            restoreArmed = false;
            restoreY = null;
            restoreSerial += 1;
        }

        function unlockScroll() {
            if (!scrollLocked) return;
            var y = savedScroll;
            scrollLocked = false;
            restoreY = y;
            restoreArmed = true;
            restoreHash = window.location.hash || "";
            restoreSerial += 1;
            document.body.style.position = "";
            document.body.style.top = "";
            document.body.style.left = "";
            document.body.style.right = "";
            document.body.style.width = "";
            putBack();
        }

        /* The live frame keeps the figure and its controls. The page title,
           the Back link, and the cite strip repeat the chapter, so they
           stay out. Teach already hides the longer notes. */
        var BOOK_FIT_CSS = [
            "html.viz-book h1,",
            "html.viz-book .demo-topbar,",
            "html.viz-book .demo-back,",
            "html.viz-book .site-oer-strip {",
            "  display: none !important;",
            "}"
        ].join("\n");

        function frameDocument(frame) {
            try {
                return frame.contentDocument;
            } catch (err) {
                return null;
            }
        }

        function ensureBookFit(doc) {
            if (!doc || !doc.head || !doc.body) return;
            doc.documentElement.classList.add("viz-book");
            if (doc.getElementById("viz-book-fit")) return;
            var style = doc.createElement("style");
            style.id = "viz-book-fit";
            style.textContent = BOOK_FIT_CSS;
            doc.head.appendChild(style);
        }

        function bindFrame(frame) {
            function onFrameEscape(event) {
                if (event.key !== "Escape") return;
                var pane = frame.closest && frame.closest(".book-live");
                if (!pane || !pane.classList.contains("is-live")) return;
                event.preventDefault();
                event.stopPropagation();
                if (paneCovered(pane)) {
                    showInFlow(pane);
                    return;
                }
                if (ignoreEscapeClose) return;
                releaseLive(pane, false);
            }
            function ready() {
                var doc = frameDocument(frame);
                ensureBookFit(doc);
                if (!doc || doc.documentElement.hasAttribute("data-book-escape")) return;
                doc.documentElement.setAttribute("data-book-escape", "1");
                doc.addEventListener("keydown", onFrameEscape, true);
            }
            frame.addEventListener("load", ready);
            if (frame.contentDocument && frame.contentDocument.readyState === "complete") ready();
        }

        /* The close control is always the word Exit. Fullscreen is
           added here so the chapter HTML can keep its caption. */
        function labelExit(exit) {
            if (!exit) return;
            if (exit.textContent !== "Exit") exit.textContent = "Exit";
        }

        function ensureFullscreenButtons() {
            var panes = document.querySelectorAll(".book-figure .book-live");
            var i;
            for (i = 0; i < panes.length; i++) {
                var chrome = panes[i].querySelector(".viz-pane-chrome");
                if (!chrome || chrome.querySelector(".book-fullscreen")) continue;
                var button = document.createElement("button");
                button.type = "button";
                button.className = "viz-chrome-btn book-fullscreen";
                button.textContent = "Fullscreen";
                button.setAttribute("aria-pressed", "false");
                var exit = chrome.querySelector(".book-exit");
                if (exit) chrome.insertBefore(button, exit);
                else chrome.appendChild(button);
            }
        }

        function fullscreenButton(pane) {
            return pane ? pane.querySelector(".book-fullscreen") : null;
        }

        function markFullscreen(pane, on) {
            var button = fullscreenButton(pane);
            if (!button) return;
            button.setAttribute("aria-pressed", on ? "true" : "false");
        }

        function focusExit(pane, preventScroll) {
            var exit = pane.querySelector(".book-exit");
            labelExit(exit);
            if (!exit || !exit.focus) return;
            try {
                exit.focus(preventScroll ? { preventScroll: true } : undefined);
            } catch (err) {
                exit.focus();
            }
        }

        function stillButton(pane) {
            var figure = pane && pane.parentNode;
            return figure ? figure.querySelector(".book-still") : null;
        }

        /* The browser Fullscreen API often refuses a div that holds an iframe
           in a normal phone tab. The card then fills the screen in the page.
           That cover is only for a Fullscreen click the browser refused. */
        function applyImmersive(pane) {
            if (!pane || activeFullscreen() === pane || pane.classList.contains("is-immersive-pane")) return;
            lockScroll();
            document.body.classList.add("is-immersive");
            pane.classList.add("is-immersive-pane");
            focusExit(pane);
            if (!pane.hasAttribute("data-book-immersive-history")) {
                try {
                    history.pushState({ bookImmersive: 1 }, "", window.location.href);
                    pane.setAttribute("data-book-immersive-history", "1");
                } catch (err) {}
            }
        }

        function clearImmersive(pane, fromPop) {
            if (!pane) pane = document.querySelector(".book-figure .viz-pane.is-immersive-pane");
            var pushed = pane && pane.hasAttribute("data-book-immersive-history");
            if (pane) {
                pane.removeAttribute("data-book-immersive-history");
                pane.classList.remove("is-immersive-pane");
            }
            if (!document.querySelector(".book-figure .viz-pane.is-immersive-pane")) {
                document.body.classList.remove("is-immersive");
                unlockScroll();
            }
            if (pushed && !fromPop) {
                try {
                    history.back();
                } catch (err) {
                    settleRestore();
                }
            }
        }

        function paneCovered(pane) {
            return !!pane && (activeFullscreen() === pane || pane.classList.contains("is-immersive-pane"));
        }

        /* Fullscreen is a second step. Opening the still does not ask
           for it. A refusal uses the in-page cover. */
        function enterFullscreen(pane) {
            function settled() {
                /* Exit can win the race against the fullscreen promise. */
                if (!pane.classList.contains("is-live")) {
                    if (activeFullscreen() === pane) exitFullscreen();
                    return;
                }
                if (activeFullscreen() === pane) {
                    if (pane.classList.contains("is-immersive-pane")) clearImmersive(pane, true);
                    markFullscreen(pane, true);
                    focusExit(pane, true);
                    return;
                }
                applyImmersive(pane);
                markFullscreen(pane, true);
            }
            requestFullscreen(pane).then(function () {
                window.requestAnimationFrame(settled);
            }).catch(function () {
                settled();
            });
        }

        /* Leave the cover and keep the demonstration in the figure. */
        function showInFlow(pane) {
            if (!pane) return;
            if (pane.classList.contains("is-immersive-pane")) clearImmersive(pane, false);
            if (activeFullscreen() === pane) exitFullscreen();
            if (!paneCovered(pane)) markFullscreen(pane, false);
            focusExit(pane, true);
        }

        /* Drop the live frame so a demonstration is not left running, and
           put the keyboard back on the card that opened it. */
        function releaseLive(pane, fromPop) {
            if (!pane || !pane.classList.contains("is-live")) return;
            var button = stillButton(pane);
            var immersive = pane.classList.contains("is-immersive-pane");
            if (immersive) clearImmersive(pane, fromPop);
            pane.classList.remove("is-live");
            pane.setAttribute("aria-hidden", "true");
            pane.setAttribute("inert", "");
            var frame = pane.querySelector("iframe");
            if (frame) frame.remove();
            if (!immersive && activeFullscreen()) exitFullscreen();
            if (button && button.focus) button.focus({ preventScroll: true });
        }

        function openStill(button) {
            var pane = button.parentNode && button.parentNode.querySelector(".viz-pane");
            if (!pane || pane.classList.contains("is-live")) return;
            var open = document.querySelector(".book-figure .book-live.is-live");
            if (open) releaseLive(open, false);
            var base = button.getAttribute("data-demo");
            if (!base) return;
            var teach = document.documentElement.classList.contains("viz-teach");
            var stage = pane.querySelector(".viz-pane-stage");
            var frame = document.createElement("iframe");
            var title = button.querySelector(".book-still-title");
            frame.title = title ? title.textContent : button.textContent;
            frame.setAttribute("allow", "fullscreen");
            frame.setAttribute("allowfullscreen", "");
            frame.src = base + "?embed=shell&" + (teach ? "teach=1" : "learn=1");
            stage.appendChild(frame);
            bindFrame(frame);
            pane.classList.add("is-live");
            pane.removeAttribute("aria-hidden");
            pane.removeAttribute("inert");
            labelExit(pane.querySelector(".book-exit"));
            markFullscreen(pane, false);
            /* The chapter address stays as it is. The demonstration is
               only the iframe's src. */
            focusExit(pane, true);
        }

        /* One Escape both leaves fullscreen and fires this key. The
           flag keeps that key from also closing the figure. */
        var ignoreEscapeClose = false;

        function endIfFullscreenLeft() {
            var pane = document.querySelector(".book-figure .book-live.is-live");
            if (!pane) return;
            if (activeFullscreen() === pane) {
                if (pane.classList.contains("is-immersive-pane")) clearImmersive(pane, true);
                markFullscreen(pane, true);
                return;
            }
            if (pane.classList.contains("is-immersive-pane")) {
                markFullscreen(pane, true);
                return;
            }
            ignoreEscapeClose = true;
            window.setTimeout(function () {
                ignoreEscapeClose = false;
            }, 400);
            markFullscreen(pane, false);
        }

        ensureFullscreenButtons();

        document.addEventListener("click", function (event) {
            var still = event.target.closest && event.target.closest(".book-still");
            if (still) {
                event.preventDefault();
                openStill(still);
                return;
            }
            var fullscreen = event.target.closest && event.target.closest(".book-fullscreen");
            if (fullscreen) {
                var host = fullscreen.closest(".viz-pane");
                if (!host || !host.classList.contains("is-live")) return;
                event.preventDefault();
                if (paneCovered(host)) showInFlow(host);
                else enterFullscreen(host);
                return;
            }
            var exit = event.target.closest && event.target.closest(".book-exit");
            if (!exit) return;
            var pane = exit.closest(".viz-pane");
            if (!pane) return;
            event.preventDefault();
            if (paneCovered(pane)) {
                showInFlow(pane);
                return;
            }
            releaseLive(pane, false);
        });

        document.addEventListener("keydown", function (event) {
            if (event.key !== "Escape") return;
            var pane = document.querySelector(".book-figure .book-live.is-live");
            if (!pane) return;
            if (paneCovered(pane)) {
                event.preventDefault();
                showInFlow(pane);
                return;
            }
            if (ignoreEscapeClose) return;
            event.preventDefault();
            releaseLive(pane, false);
        });

        window.addEventListener("popstate", function () {
            var pane = document.querySelector(".book-figure .viz-pane.is-immersive-pane");
            if (pane) {
                clearImmersive(pane, true);
                markFullscreen(pane, false);
            }
            if (!restoreArmed) return;
            /* A contents link moves to another hash. The Back that left
               the cover does not. */
            if ((window.location.hash || "") !== restoreHash) {
                cancelRestore();
                return;
            }
            settleRestore();
        });

        document.addEventListener("fullscreenchange", endIfFullscreenLeft);
        document.addEventListener("webkitfullscreenchange", endIfFullscreenLeft);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", boot);
    } else {
        boot();
    }
})();
