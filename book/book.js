/*
 * Book view. The introduction and each chapter scroll. A still opens
 * its demonstration in the chapter column, the way Catalog opens one
 * in the pane beside the rail. The top bar and the table of contents
 * stay. Back returns to that still. Fullscreen uses the browser
 * Fullscreen API on that column. This file does not turn pages. The
 * side menu is the table of contents, and it stays under the top bar
 * while the page scrolls.
 * Introduction is the first entry. Suggested answers is the last.
 * A page expands only the open chapter, or the open back-matter page.
 * Part titles match the part headings in the chapter HTML.
 * Statistics is the working name for the existing chapters.
 */
(function () {
    var BOOK_PARTS = {
        statistics: {
            id: "part-statistics",
            title: "Part 1 – Statistics",
            file: "chapter-1.html"
        },
        psychostatistics: {
            id: "part-psychostatistics",
            title: "Part 2 – Psychostatistics",
            file: "chapter-10.html"
        }
    };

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
            part: "statistics",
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
            part: "statistics",
            sections: [
                {
                    id: "from-process-to-distribution",
                    title: "From process to distribution",
                    items: [
                        ["demo", "demo-stats-conceptual-hierarchy", "The 5-Level Conceptual Hierarchy of Statistics"],
                        ["demo", "demo-pmf-pdf-cdf", "PMF, PDF, and CDF"],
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
                        ["demo", "demo-kapteyn-skew-machine", "Kapteyn’s Skew Machine"],
                        ["selftest", "self-test-counts-arrivals-and-the-board", "Self-test: Counts, arrivals, and the board"]
                    ]
                },
                {
                    id: "sampling-distributions-and-intervals",
                    title: "Sampling distributions and intervals",
                    items: [
                        ["demo", "demo-central-limit-theorem", "Central Limit Theorem (CLT)"],
                        ["demo", "demo-horowitz-1974-simulation-CLT", "Horowitz (1974) CLT Simulation"],
                        ["demo", "demo-tasting-soup", "A soup analogy of statistical inference"],
                        ["demo", "demo-target-analogy-confidence-intervals", "Target Analogy of Confidence Intervals"],
                        ["selftest", "self-test-sampling-distributions-and-intervals", "Self-test: Sampling distributions and intervals"]
                    ]
                },
                {
                    id: "from-chi-square-to-goodness-of-fit",
                    title: "From chi-square to goodness-of-fit",
                    items: [
                        ["demo", "demo-chi-square-distribution", "Chi-Square Distribution"],
                        ["demo", "demo-chi-square-squared-distance", "Chi-Square as Squared Distance"],
                        ["demo", "demo-binomial-counts-to-chi-square", "From Binomial Counts to Chi-Square"],
                        ["demo", "demo-chi-square-goodness-of-fit", "Pearson’s χ² Goodness-of-Fit"],
                        ["demo", "demo-chi-square-independence-2x2", "χ² Roulette: Goodness-of-Fit vs Independence"],
                        ["selftest", "self-test-from-chi-square-to-goodness-of-fit", "Self-test: From chi-square to goodness-of-fit"]
                    ]
                }
            ],
            references: "references"
        },
        {
            file: "chapter-3.html",
            id: "comparing-means",
            title: "Chapter 3 – Comparing means",
            part: "statistics",
            sections: [
                {
                    id: "t-test",
                    title: "t-test",
                    items: [
                        ["demo", "demo-z-distribution-vs-t-distribution", "z-Distribution vs t-Distribution"],
                        ["demo", "demo-independent-t-test-simulation", "Independent Samples t-Test"],
                        ["demo", "demo-mann-whitney-u", "Wilcoxon–Mann–Whitney test"],
                        ["demo", "demo-mann-whitney-u-p-value", "Wilcoxon–Mann–Whitney test statistical inference"],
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
            part: "statistics",
            sections: [
                {
                    id: "association",
                    title: "Association",
                    items: [
                        ["demo", "demo-covariance-and-correlation", "Covariance and Correlation"],
                        ["demo", "demo-variance-explained", "Variance Explained"],
                        ["demo", "demo-additivity-of-variance", "Additivity of Variance & SS"],
                        ["selftest", "self-test-association", "Self-test: Association"]
                    ]
                }
            ],
            references: "references"
        },
        {
            file: "chapter-5.html",
            id: "simple-linear-regression",
            title: "Chapter 5 – Simple Linear Regression",
            part: "statistics",
            sections: [
                {
                    id: "simple-linear-regression",
                    title: "Simple Linear Regression",
                    items: [
                        ["demo", "demo-ols-simple-linear-regression", "Ordinary Least Squares (OLS)"],
                        ["demo", "demo-galton-regression-to-the-mean", "Galton’s Regression to the Mean"]
                    ]
                }
            ],
            references: "references"
        },
        {
            file: "chapter-6.html",
            id: "multiple-regression",
            title: "Chapter 6 – Multiple Regression",
            part: "statistics",
            sections: [
                {
                    id: "multiple-regression",
                    title: "Multiple Regression",
                    items: [
                        ["demo", "demo-multiple-regression-sst-ssm-sse", "Multiple Regression"],
                        ["demo", "demo-multiple-regression-anova-equivalence", "Multiple Regression and ANOVA Equivalence"]
                    ]
                },
                {
                    id: "moderation",
                    title: "Moderation",
                    items: [
                        ["demo", "demo-moderation-vs-mediation", "Moderation vs Mediation"],
                        ["demo", "demo-moderation-mean-centering", "Moderation and Mean-Centering"],
                        ["demo", "demo-moderation-johnson-neyman", "Moderation: Simple Slopes and Johnson-Neyman"],
                        ["demo", "demo-moderation-pitfalls-lab", "When a Moderation Test Misleads"]
                    ]
                }
            ],
            references: "references"
        },
        {
            file: "chapter-7.html",
            id: "regression-matrix-summary",
            title: "Chapter 7 – Regression in Matrix & Summary Form",
            part: "statistics",
            sections: [
                {
                    id: "regression-matrix-summary",
                    title: "Regression in Matrix & Summary Form",
                    items: [
                        ["demo", "demo-regression-data-to-matrices", "Linear Regression in Matrix Form"],
                        ["demo", "demo-matrix-partitioning-variation", "Partitioning variation with variance-covariance matrix"],
                        ["demo", "demo-regression-without-raw-data", "Regression Without Raw Data: Power and Pitfalls"]
                    ]
                }
            ],
            references: "references"
        },
        {
            file: "chapter-8.html",
            id: "logistic-regression",
            title: "Chapter 8 – Logistic Regression",
            part: "statistics",
            sections: [
                {
                    id: "logistic-regression",
                    title: "Logistic Regression",
                    items: [
                        ["demo", "demo-logistic-regression", "Logistic Regression"]
                    ]
                }
            ],
            references: "references"
        },
        {
            file: "chapter-9.html",
            id: "assumption-tests",
            title: "Chapter 9 – Assumption tests",
            part: "statistics",
            sections: [
                {
                    id: "normality-and-fit",
                    title: "Normality and fit",
                    items: [
                        ["demo", "demo-shapiro-wilk-qq-regression", "Shapiro–Wilk on the Q–Q Plot"],
                        ["demo", "demo-shapiro-wilk-extensions", "Shapiro–Wilk: Extensions and Limitations"],
                        ["demo", "demo-kolmogorov-smirnov", "Kolmogorov–Smirnov Test"],
                        ["demo", "demo-null-distribution-of-d", "The Null Distribution of D"],
                        ["demo", "demo-kolmogorov-smirnov-power-and-pitfalls", "Kolmogorov–Smirnov: Power and Pitfalls"],
                        ["demo", "demo-kolmogorov-smirnov-vs-shapiro-wilk-and-chi-square", "Kolmogorov–Smirnov vs Shapiro–Wilk and χ²"],
                        ["selftest", "self-test-kolmogorov-smirnov", "Self-test: Kolmogorov–Smirnov"]
                    ]
                },
                {
                    id: "conditions-for-an-f",
                    title: "Conditions for an F",
                    items: [
                        ["demo", "demo-anova-assumptions", "ANOVA Assumptions"],
                        ["demo", "demo-levene-test", "Levene’s Test"],
                        ["selftest", "self-test-conditions-for-an-f", "Self-test: Conditions for an F"]
                    ]
                }
            ],
            references: "references"
        },
        {
            file: "chapter-10.html",
            id: "psychophysics",
            title: "Chapter 10 – Psychophysics",
            part: "psychostatistics",
            sections: [
                {
                    id: "from-binary-decisions-to-precision",
                    title: "From binary decisions to precision",
                    items: [
                        ["demo", "demo-recovering-sigma-c-binary", "From binary decisions to proportion correct to precision"]
                    ]
                }
            ],
            references: "references"
        },
        {
            file: "chapter-11.html",
            id: "cognitive-models",
            title: "Chapter 11 – Cognitive models",
            part: "psychostatistics",
            sections: [
                {
                    id: "signal-detection",
                    title: "Signal detection",
                    items: [
                        ["demo", "demo-signal-detection-theory", "Signal Detection Theory (SDT)"],
                        ["demo", "demo-signal-detection-roc", "Receiver Operating Characteristic (ROC) Curves and Decisions"],
                        ["demo", "demo-sdt-as-regression", "Signal Detection Theory as Probit Regression"],
                        ["demo", "demo-probit-regression", "Probit Regression"],
                        ["selftest", "self-test-signal-detection", "Self-test: Signal detection"]
                    ]
                }
            ],
            references: "references"
        }
    ];

    /* Back matter is not a chapter, so it is not numbered with the chapters.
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
                        ["answers-2-4", "2.4 From chi-square to goodness-of-fit"]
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
                },
                {
                    id: "answers-chapter-5",
                    title: "Chapter 5 – Simple Linear Regression",
                    sections: [
                        ["answers-5-1", "5.1 Simple Linear Regression"]
                    ]
                },
                {
                    id: "answers-chapter-6",
                    title: "Chapter 6 – Multiple Regression",
                    sections: [
                        ["answers-6-1", "6.1 Multiple Regression"],
                        ["answers-6-2", "6.2 Moderation"]
                    ]
                },
                {
                    id: "answers-chapter-7",
                    title: "Chapter 7 – Regression in Matrix & Summary Form",
                    sections: [
                        ["answers-7-1", "7.1 Regression in Matrix & Summary Form"]
                    ]
                },
                {
                    id: "answers-chapter-8",
                    title: "Chapter 8 – Logistic Regression",
                    sections: [
                        ["answers-8-1", "8.1 Logistic Regression"]
                    ]
                },
                {
                    id: "answers-chapter-9",
                    title: "Chapter 9 – Assumption tests",
                    sections: [
                        ["answers-9-1", "9.1 Normality and fit"],
                        ["answers-9-2", "9.2 Conditions for an F"]
                    ]
                },
                {
                    id: "answers-chapter-10",
                    title: "Chapter 10 – Psychophysics",
                    sections: [
                        ["answers-10-1", "10.1 From binary decisions to precision"]
                    ]
                },
                {
                    id: "answers-chapter-11",
                    title: "Chapter 11 – Cognitive models",
                    sections: [
                        ["answers-11-1", "11.1 Signal detection"]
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

    /* A numbered chapter or part title breaks after the en dash, so
       the title stays on the second line instead of hanging under the
       first words. Introduction and Suggested answers have no dash
       and stay one line. The space after the dash stays in the link,
       so the name is still the full title. */
    function appendChapterMenuTitle(link, title) {
        var dash = " – ";
        var at = title.indexOf(dash);
        var head = at < 0 ? "" : title.slice(0, at);
        if (!/^(?:Chapter|Part) \d+$/.test(head)) {
            link.textContent = title;
            return;
        }
        link.classList.add("book-menu-chapter-split");
        var number = document.createElement("span");
        number.className = "book-menu-chapter-number";
        number.textContent = head + " – ";
        var name = document.createElement("span");
        name.className = "book-menu-chapter-name";
        name.textContent = title.slice(at + dash.length);
        link.appendChild(number);
        link.appendChild(name);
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

    function partHeading(part, here) {
        var onThisPage = part.file === here;
        var block = document.createElement("p");
        block.className = "book-menu-part";
        var link = document.createElement("a");
        link.href = itemHref(part.file, part.id, onThisPage);
        appendChapterMenuTitle(link, part.title);
        block.appendChild(link);
        return block;
    }

    function renderContents(panel) {
        var here = chapterFile();
        panel.textContent = "";
        var seenPart = "";
        BOOK_CONTENTS.forEach(function (chapter, chapterIndex) {
            if (chapter.part && chapter.part !== seenPart) {
                seenPart = chapter.part;
                panel.appendChild(partHeading(BOOK_PARTS[chapter.part], here));
            }
            var onThisPage = chapter.file === here;
            var block = document.createElement("div");
            block.className = "book-toc-chapter" + (onThisPage ? " is-current" : "");
            var heading = document.createElement("p");
            heading.className = "book-menu-chapter";
            var chapterLink = document.createElement("a");
            chapterLink.href = itemHref(chapter.file, chapter.id, onThisPage);
            appendChapterMenuTitle(chapterLink, chapter.title);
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
            appendChapterMenuTitle(link, entry.title);
            if (onThisPage) link.setAttribute("aria-current", "page");
            heading.appendChild(link);
            block.appendChild(heading);
            if (onThisPage) {
                entry.chapters.forEach(function (chapter) {
                    var chapterLink = document.createElement("a");
                    chapterLink.className = "book-section-link";
                    chapterLink.href = itemHref(entry.file, chapter.id, true);
                    appendChapterMenuTitle(chapterLink, chapter.title);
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
        panel.appendChild(coverThumb());
    }

    /* The still of the locked cover. It sits under Download PDF in
       this rail. The footer link is separate and stays words only.
       The PDF builder reads the article, not this menu. */
    function coverThumb() {
        var link = document.createElement("a");
        link.className = "book-cover-thumb";
        link.href = "visual-demonstrations.pdf";
        var img = document.createElement("img");
        img.src = "cover-6x9.png";
        img.width = 864;
        img.height = 1296;
        img.alt = "Cover of Visual Demonstrations of Statistical Concepts";
        link.appendChild(img);
        return link;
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

    /* The top bar grows with the notebook ruler. The contents bar
       sticks just under that measured height. */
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
        var menuPhone = window.matchMedia("(max-width: 640px)");
        var menuChosen = false;

        function setMenu(open) {
            if (!menu || !menuButton) return;
            menu.classList.toggle("is-collapsed", !open);
            if (menuShell) menuShell.classList.toggle("is-menu-collapsed", !open);
            menuButton.setAttribute("aria-expanded", open ? "true" : "false");
            menuButton.setAttribute("aria-label", open ? "Hide table of contents" : "Show table of contents");
            document.body.classList.toggle("is-book-contents-open", !!open);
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
                if (!link || !menuPhone.matches) return;
                setMenu(false);
            });
            document.addEventListener("keydown", function (event) {
                if (!event || event.key !== "Escape") return;
                if (!menu || menu.classList.contains("is-collapsed")) return;
                if (menuWide.matches) return;
                if (document.body.classList.contains("is-immersive")
                    || document.fullscreenElement
                    || document.webkitFullscreenElement) return;
                event.preventDefault();
                if (event.stopPropagation) event.stopPropagation();
                menuChosen = true;
                setMenu(false);
                menuButton.focus();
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
                /* The chapter is hidden while a demonstration fills the
                   column, so a scroll reading would mark the top. */
                if (document.body.classList.contains("is-book-demo")) return;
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

        mountColumnDemo();
    }

    /* One pane for the chapter column. A still opens it across
       article.book-doc. On a tablet and on a wide screen the top bar
       and the contents stay. A phone hides that chrome so the
       demonstration fills the window under one slim bar. The chapter
       text is hidden until Back. The address is not given a demo query.
       Fullscreen is the browser API on this pane. A refusal hides the
       top bar and the contents instead. Leaving that cover returns to
       the column. It does not close the demonstration. */
    function mountColumnDemo() {
        var doc = document.querySelector("article.book-doc");
        if (!doc || !document.querySelector(".book-still")) return;

        var pane = document.createElement("section");
        pane.className = "viz-pane book-doc-pane";
        pane.id = "book-viz-pane";
        pane.hidden = true;
        pane.setAttribute("aria-hidden", "true");
        pane.setAttribute("inert", "");
        pane.setAttribute("aria-label", "Demonstration");

        var chrome = document.createElement("div");
        chrome.className = "viz-pane-chrome";

        var backBtn = document.createElement("button");
        backBtn.type = "button";
        backBtn.className = "viz-chrome-btn book-back";
        backBtn.textContent = "Back";

        var titleNode = document.createElement("h2");
        titleNode.className = "book-pane-title";
        titleNode.id = "book-viz-title";

        var teachSwitch = document.createElement("div");
        teachSwitch.className = "viz-mode-switch";
        teachSwitch.id = "book-viz-teach";
        teachSwitch.setAttribute("role", "radiogroup");
        teachSwitch.setAttribute("aria-label", "Teach or Learn");

        function makeChoice(choice, label) {
            var button = document.createElement("button");
            button.type = "button";
            button.setAttribute("role", "radio");
            button.setAttribute("data-viz-teach-choice", choice);
            button.textContent = label;
            return button;
        }
        teachSwitch.appendChild(makeChoice("teach", "Teach"));
        teachSwitch.appendChild(makeChoice("learn", "Learn"));

        var fullscreenBtn = document.createElement("button");
        fullscreenBtn.type = "button";
        fullscreenBtn.className = "viz-chrome-btn book-fullscreen";
        fullscreenBtn.textContent = "Fullscreen";
        fullscreenBtn.setAttribute("aria-pressed", "false");

        var exitBtn = document.createElement("button");
        exitBtn.type = "button";
        exitBtn.className = "viz-chrome-btn book-exit";
        exitBtn.textContent = "Exit";
        exitBtn.hidden = true;

        chrome.appendChild(backBtn);
        chrome.appendChild(titleNode);
        chrome.appendChild(teachSwitch);
        chrome.appendChild(fullscreenBtn);
        chrome.appendChild(exitBtn);

        var stage = document.createElement("div");
        stage.className = "viz-pane-stage";
        pane.appendChild(chrome);
        pane.appendChild(stage);
        doc.appendChild(pane);
        wireTeach(teachSwitch);

        var openedStill = null;
        var savedScroll = null;
        var coverToken = 0;
        var coverPending = false;
        var ignoreEscapeClose = false;
        var fsObserver = null;
        var fsBody = null;
        var fsLock = false;
        var fsScheduled = false;
        var fsViewportW = 0;
        var fsViewportH = 0;
        var fsFill = 0;
        var fsCommitted = 0;
        var fsProbed = false;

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
            if (!activeFullscreen()) return Promise.resolve();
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

        /* A home-screen window often cannot start element fullscreen.
           The button would sit there. That window is the refusal. */
        function homeScreenWebApp() {
            if (typeof navigator !== "undefined" && navigator.standalone === true) return true;
            if (!window.matchMedia) return false;
            return window.matchMedia("(display-mode: standalone)").matches
                || window.matchMedia("(display-mode: minimal-ui)").matches
                || window.matchMedia("(display-mode: fullscreen)").matches;
        }

        function fullscreenApiEnabled() {
            var flags = [
                document.fullscreenEnabled,
                document.webkitFullscreenEnabled,
                document.mozFullScreenEnabled,
                document.msFullscreenEnabled
            ];
            var i, sawFalse = false;
            for (i = 0; i < flags.length; i++) {
                if (flags[i] === true) return true;
                if (flags[i] === false) sawFalse = true;
            }
            if (sawFalse) return false;
            var el = document.documentElement;
            if (!el) return false;
            return typeof el.requestFullscreen === "function"
                || typeof el.webkitRequestFullscreen === "function"
                || typeof el.webkitRequestFullScreen === "function";
        }

        function frameDocument(frame) {
            try {
                return frame.contentDocument;
            } catch (err) {
                return null;
            }
        }

        function paneCovered() {
            return activeFullscreen() === pane || pane.classList.contains("is-immersive-pane");
        }

        function syncChrome() {
            var on = paneCovered();
            fullscreenBtn.hidden = !!on;
            fullscreenBtn.setAttribute("aria-pressed", on ? "true" : "false");
            exitBtn.hidden = !on;
        }

        function shellScroller() {
            var shell = document.querySelector(".book-shell");
            if (!shell) return null;
            var oy = window.getComputedStyle(shell).overflowY;
            if (oy === "auto" || oy === "scroll" || oy === "overlay") return shell;
            return null;
        }

        function captureScroll() {
            var shell = shellScroller();
            var root = document.scrollingElement || document.documentElement;
            return {
                shellTop: shell ? shell.scrollTop : null,
                windowTop: window.scrollY || root.scrollTop || 0
            };
        }

        function writeScroll(saved) {
            if (!saved) return;
            if (saved.shellTop != null) {
                var shell = document.querySelector(".book-shell");
                if (shell) shell.scrollTop = saved.shellTop;
                return;
            }
            window.scrollTo(0, saved.windowTop);
        }

        function stillInView(button) {
            if (!button || !button.getBoundingClientRect) return true;
            var rect = button.getBoundingClientRect();
            var shell = shellScroller();
            var top = 0;
            var bottom = window.innerHeight || 0;
            if (shell) {
                var box = shell.getBoundingClientRect();
                top = box.top;
                bottom = box.bottom;
            }
            return rect.bottom > top + 8 && rect.top < bottom - 8;
        }

        function restoreSoon(saved, button) {
            function put() {
                writeScroll(saved);
                if (button && !stillInView(button) && button.scrollIntoView) {
                    button.scrollIntoView({ block: "nearest", inline: "nearest" });
                }
            }
            put();
            window.requestAnimationFrame(function () {
                put();
                window.requestAnimationFrame(function () {
                    put();
                    if (button && button.focus) {
                        try {
                            button.focus({ preventScroll: true });
                        } catch (err) {
                            button.focus();
                        }
                    }
                });
            });
        }

        function clearFullscreenScroll() {
            if (fsObserver) {
                fsObserver.disconnect();
                fsObserver = null;
            }
            fsBody = null;
            fsFill = 0;
            fsCommitted = 0;
            fsProbed = false;
            var frame = stage.querySelector("iframe");
            if (frame) frame.style.height = "";
        }

        function watchFullscreenBody(body) {
            if (!body || typeof ResizeObserver === "undefined") return;
            if (fsBody === body && fsObserver) return;
            if (fsObserver) fsObserver.disconnect();
            fsBody = body;
            fsObserver = new ResizeObserver(function () {
                if (fsLock) return;
                scheduleFullscreenScroll();
            });
            fsObserver.observe(body);
        }

        function scheduleFullscreenScroll() {
            if (fsScheduled) return;
            fsScheduled = true;
            window.requestAnimationFrame(function () {
                fsScheduled = false;
                syncFullscreenScroll();
            });
        }

        /* The fullscreen element has to overflow, or a vertical swipe
           is taken by the browser and leaves fullscreen. The
           demonstration scrolls inside the iframe, so the iframe is
           sized to the document while this pane is fullscreen. One
           later pass picks up content that arrived after the first
           measure. A second overflow after that is the viewport
           feeding back, and it is not chased. */
        function syncFullscreenScroll() {
            if (fsLock) return;
            var frame = stage.querySelector("iframe");
            if (!frame || activeFullscreen() !== pane) {
                clearFullscreenScroll();
                return;
            }
            var framed = frameDocument(frame);
            if (!framed || !framed.body) return;
            var scrolling = framed.scrollingElement || framed.documentElement;
            var bar = pane.querySelector(".viz-pane-chrome");
            var chromeH = bar ? bar.getBoundingClientRect().height : 0;
            var fill = Math.ceil(Math.max(0, pane.clientHeight - chromeH));
            if (fill < 1) return;
            fsLock = true;
            try {
                var current = Math.round(frame.getBoundingClientRect().height);
                if (fill !== fsFill) {
                    fsFill = fill;
                    fsCommitted = 0;
                    fsProbed = false;
                }
                if (fsCommitted && Math.abs(current - fsCommitted) <= 1) {
                    var extra = scrolling.scrollHeight - scrolling.clientHeight;
                    if (extra <= 1 || fsProbed) {
                        if (frame.style.height !== fsCommitted + "px") frame.style.height = fsCommitted + "px";
                        watchFullscreenBody(framed.body);
                        return;
                    }
                    fsProbed = true;
                    fsCommitted = 0;
                    frame.style.height = fill + "px";
                    scheduleFullscreenScroll();
                    return;
                }
                if (Math.abs(current - fill) > 1) {
                    frame.style.height = fill + "px";
                    scheduleFullscreenScroll();
                    return;
                }
                var overflow = scrolling.scrollHeight - scrolling.clientHeight;
                fsCommitted = overflow > 1 ? Math.ceil(scrolling.scrollHeight) : fill;
                frame.style.height = fsCommitted + "px";
                watchFullscreenBody(framed.body);
            } finally {
                fsLock = false;
            }
        }

        function resyncFullscreenViewport() {
            var frame = stage.querySelector("iframe");
            if (!frame || activeFullscreen() !== pane) return;
            if (window.innerWidth === fsViewportW && window.innerHeight === fsViewportH) return;
            fsViewportW = window.innerWidth;
            fsViewportH = window.innerHeight;
            fsFill = 0;
            fsCommitted = 0;
            fsProbed = false;
            frame.style.height = "";
            scheduleFullscreenScroll();
        }

        function clearImmersive() {
            pane.classList.remove("is-immersive-pane");
            document.body.classList.remove("is-immersive");
        }

        function applyImmersive() {
            if (!document.body.classList.contains("is-book-demo")) return;
            if (activeFullscreen() === pane) return;
            document.body.classList.add("is-immersive");
            pane.classList.add("is-immersive-pane");
            syncChrome();
        }

        function armEscapeGuard() {
            ignoreEscapeClose = true;
            window.setTimeout(function () {
                ignoreEscapeClose = false;
            }, 400);
        }

        /* Leave the screen cover and keep the demonstration in the column. */
        function leaveCover() {
            coverToken += 1;
            coverPending = false;
            armEscapeGuard();
            clearImmersive();
            if (activeFullscreen() === pane) exitFullscreen();
            else {
                clearFullscreenScroll();
                syncChrome();
            }
        }

        function enterCover() {
            var token = ++coverToken;
            coverPending = true;
            function current() {
                return token === coverToken && document.body.classList.contains("is-book-demo");
            }
            function settled() {
                coverPending = false;
                if (!current()) {
                    if (activeFullscreen() === pane) exitFullscreen();
                    return;
                }
                if (activeFullscreen() === pane) {
                    clearImmersive();
                    syncChrome();
                    fsViewportW = window.innerWidth;
                    fsViewportH = window.innerHeight;
                    scheduleFullscreenScroll();
                    return;
                }
                applyImmersive();
            }
            if (homeScreenWebApp() && !fullscreenApiEnabled()) {
                if (current()) applyImmersive();
                coverPending = false;
                return;
            }
            requestFullscreen(pane).then(settled).catch(function () {
                coverPending = false;
                if (!current()) return;
                if (activeFullscreen() === pane) syncChrome();
                else applyImmersive();
            });
        }

        function closeDemo(options) {
            options = options || {};
            if (!document.body.classList.contains("is-book-demo")) return;
            coverToken += 1;
            coverPending = false;
            var restore = options.restore !== false;
            var button = openedStill;
            var saved = savedScroll;
            openedStill = null;
            savedScroll = null;
            if (activeFullscreen() === pane) exitFullscreen();
            clearImmersive();
            clearFullscreenScroll();
            var frame = stage.querySelector("iframe");
            if (frame) frame.remove();
            pane.hidden = true;
            pane.setAttribute("aria-hidden", "true");
            pane.setAttribute("inert", "");
            document.body.classList.remove("is-book-demo");
            syncChrome();
            if (restore) restoreSoon(saved, button);
        }

        function stillTitle(button) {
            var block = button.closest && button.closest(".book-demo");
            var heading = block && block.querySelector("h3");
            var text = heading ? heading.textContent.replace(/\s+/g, " ").trim() : "";
            if (text) return text;
            var name = button.querySelector(".book-still-name");
            text = name ? name.textContent.replace(/\s+/g, " ").trim() : "";
            return text || "Demonstration";
        }

        function openStill(button) {
            if (!button || document.body.classList.contains("is-book-demo")) return;
            var base = button.getAttribute("data-demo");
            if (!base) return;
            var src;
            try {
                src = new URL(base, window.location.href);
            } catch (err) {
                return;
            }
            savedScroll = captureScroll();
            openedStill = button;
            var title = stillTitle(button);
            titleNode.textContent = title;
            pane.setAttribute("aria-label", title);
            var frame = document.createElement("iframe");
            frame.title = title;
            frame.setAttribute("allow", "fullscreen");
            frame.setAttribute("allowfullscreen", "");
            var teachOn = document.documentElement.classList.contains("viz-teach");
            src.hash = "";
            src.searchParams.set("embed", "shell");
            if (teachOn) src.searchParams.set("teach", "1");
            else src.searchParams.set("learn", "1");
            frame.src = src.href;
            stage.appendChild(frame);
            bindFrame(frame);
            pane.hidden = false;
            pane.removeAttribute("aria-hidden");
            pane.removeAttribute("inert");
            document.body.classList.add("is-book-demo");
            syncChrome();
            if (backBtn.focus) {
                try {
                    backBtn.focus({ preventScroll: true });
                } catch (err) {
                    backBtn.focus();
                }
            }
        }

        function bindFrame(frame) {
            function ready() {
                if (frame.getAttribute("data-book-escape") === "1") return;
                var framed = frameDocument(frame);
                if (!framed || !framed.documentElement) return;
                frame.setAttribute("data-book-escape", "1");
                framed.addEventListener("keydown", onEscape, true);
            }
            frame.addEventListener("load", function () {
                ready();
                if (activeFullscreen() === pane) scheduleFullscreenScroll();
            });
            if (frame.contentDocument && frame.contentDocument.readyState === "complete") ready();
        }

        /* One Escape both leaves fullscreen and may also reach this
           listener. The guard keeps that key from closing the column. */
        function onEscape(event) {
            if (!event || event.key !== "Escape") return;
            if (!document.body.classList.contains("is-book-demo")) return;
            var contents = document.querySelector(".book-menu");
            if (contents && !contents.classList.contains("is-collapsed")
                && !window.matchMedia("(min-width: 960px)").matches) return;
            if (paneCovered()) {
                event.preventDefault();
                if (event.stopPropagation) event.stopPropagation();
                leaveCover();
                return;
            }
            if (ignoreEscapeClose) return;
            event.preventDefault();
            if (event.stopPropagation) event.stopPropagation();
            closeDemo({ restore: true });
        }

        function onFullscreenChange() {
            if (activeFullscreen() === pane) {
                clearImmersive();
                syncChrome();
                fsViewportW = window.innerWidth;
                fsViewportH = window.innerHeight;
                scheduleFullscreenScroll();
                return;
            }
            clearFullscreenScroll();
            if (!document.body.classList.contains("is-book-demo")) return;
            if (pane.classList.contains("is-immersive-pane")) {
                syncChrome();
                return;
            }
            armEscapeGuard();
            syncChrome();
        }

        function wireTeach(group) {
            function syncChoice() {
                var on = document.documentElement.classList.contains("viz-teach");
                var buttons = group.querySelectorAll("[data-viz-teach-choice]");
                var i, selected;
                for (i = 0; i < buttons.length; i++) {
                    selected = (buttons[i].getAttribute("data-viz-teach-choice") === "teach") === on;
                    buttons[i].setAttribute("aria-checked", selected ? "true" : "false");
                    buttons[i].tabIndex = selected ? 0 : -1;
                }
            }
            var choices = group.querySelectorAll("[data-viz-teach-choice]");
            var i;
            for (i = 0; i < choices.length; i++) {
                choices[i].addEventListener("click", function (event) {
                    var choice = event.currentTarget.getAttribute("data-viz-teach-choice");
                    if (window.ProjectVizTeach && window.ProjectVizTeach.set) {
                        window.ProjectVizTeach.set(choice === "teach");
                    }
                    syncChoice();
                });
            }
            group.addEventListener("keydown", function (event) {
                var forward = event.key === "ArrowRight" || event.key === "ArrowDown";
                var back = event.key === "ArrowLeft" || event.key === "ArrowUp";
                if (!forward && !back) return;
                var buttons = group.querySelectorAll("[data-viz-teach-choice]");
                if (!buttons.length) return;
                event.preventDefault();
                var on = document.documentElement.classList.contains("viz-teach");
                var want = on ? "teach" : "learn";
                var current = 0;
                var n;
                for (n = 0; n < buttons.length; n++) {
                    if (buttons[n].getAttribute("data-viz-teach-choice") === want) current = n;
                }
                var next = forward
                    ? (current + 1) % buttons.length
                    : (current - 1 + buttons.length) % buttons.length;
                if (window.ProjectVizTeach && window.ProjectVizTeach.set) {
                    window.ProjectVizTeach.set(buttons[next].getAttribute("data-viz-teach-choice") === "teach");
                }
                syncChoice();
                buttons[next].focus();
            });
            window.addEventListener("storage", function (event) {
                if (!event || event.key !== "viz-teach") return;
                syncChoice();
            });
            syncChoice();
        }

        document.addEventListener("click", function (event) {
            var still = event.target.closest && event.target.closest(".book-still");
            if (!still || !doc.contains(still)) return;
            event.preventDefault();
            openStill(still);
        });

        backBtn.addEventListener("click", function (event) {
            event.preventDefault();
            if (paneCovered()) {
                leaveCover();
                return;
            }
            closeDemo({ restore: true });
        });

        exitBtn.addEventListener("click", function (event) {
            event.preventDefault();
            if (paneCovered()) leaveCover();
        });

        fullscreenBtn.addEventListener("click", function (event) {
            event.preventDefault();
            if (!document.body.classList.contains("is-book-demo")) return;
            if (paneCovered()) leaveCover();
            else enterCover();
        });

        var menu = document.querySelector(".book-menu");
        if (menu) {
            menu.addEventListener("click", function (event) {
                if (!document.body.classList.contains("is-book-demo")) return;
                var link = event.target.closest && event.target.closest("a[href]");
                if (!link || !menu.contains(link)) return;
                var href = link.getAttribute("href") || "";
                if (href.charAt(0) !== "#") return;
                var id = href.slice(1);
                try {
                    id = decodeURIComponent(id);
                } catch (err) {}
                if (paneCovered()) leaveCover();
                closeDemo({ restore: false });
                var target = id && document.getElementById(id);
                if (target && target.scrollIntoView) {
                    window.requestAnimationFrame(function () {
                        target.scrollIntoView();
                    });
                }
            });
        }

        document.addEventListener("keydown", onEscape, true);
        window.addEventListener("resize", function () {
            if (activeFullscreen() === pane) resyncFullscreenViewport();
        });
        ["fullscreenchange", "webkitfullscreenchange", "mozfullscreenchange", "MSFullscreenChange"].forEach(function (name) {
            document.addEventListener(name, onFullscreenChange);
        });
        ["fullscreenerror", "webkitfullscreenerror", "mozfullscreenerror", "MSFullscreenError"].forEach(function (name) {
            document.addEventListener(name, function () {
                if (!coverPending || !document.body.classList.contains("is-book-demo")) return;
                if (!activeFullscreen()) applyImmersive();
            });
        });
    }
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", boot);
    } else {
        boot();
    }
})();
