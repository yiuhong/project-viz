/*
 * Glossary and notation for the draft PDF. Definitions, symbol
 * meanings, and formula glosses are passages from the chapter HTML.
 * applyKeyTerms marks the first eligible use of each glossary term.
 */
import { readFileSync } from "node:fs";
import path from "node:path";

const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"]);

export const GLOSSARY_TITLE = "Glossary";
export const NOTATION_TITLE = "Notation and formulas";

export const CHAPTERS = [
    {
        file: "book/chapter-1.html",
        title: "Chapter 1 – Describing data",
        terms: [
            { term: "mean", pattern: "\\bmean\\b", flags: "i", definition: "add the scores and divide by how many." },
            { term: "median", pattern: "\\bmedian\\b", flags: "i", definition: "middle after sorting" },
            { term: "mode", pattern: "\\bmode\\b", flags: "i", definition: "most frequent value" },
            { term: "moment", pattern: "\\bmoments?\\b", flags: "i", definition: "averages of powers of the values (or of their deviations) are called moments." },
            { term: "sample variance", pattern: "sample variance", flags: "i", definition: "Dividing by n − 1 instead of n corrects for using the sample mean." },
            { term: "sample standard deviation", pattern: "sample standard deviation", flags: "i", definition: "the square root of the sample variance." },
            { term: "skew", pattern: "\\bskew\\b", flags: "i", definition: "a long tail on one side pulls the mean toward itself, so mean, median, and mode sit in different places. That imbalance is skew." },
            { term: "interquartile range", pattern: "\\bIQR\\b", definition: "the interquartile range, the width of the middle half." },
            { term: "kernel density estimate", pattern: "kernel density estimate", flags: "i", definition: "A kernel density estimate sets a small kernel on each point and adds those kernels, so the same pile becomes a smooth curve." },
            { term: "quantile", pattern: "\\bquantiles?\\b", flags: "i", definition: "A quantile is the value that cuts off a given share." },
            { term: "Q–Q plot", pattern: "Q–Q plots?", flags: "i", definition: "A Q–Q plot lines the sample’s quantiles up against a reference distribution, often the normal." },
        ],
        symbols: [
            ["xᵢ", "one score"],
            ["n", "how many"],
            ["Σ", "adds them"],
            ["x̄", "the mean"],
            ["s²", "the sample variance"],
            ["s", "the sample standard deviation"],
            ["σ", "the spread"],
            ["Q₁", "the first quartile"],
            ["Q₃", "the third quartile"],
            ["IQR", "the width of the middle half"],
            ["h", "the bandwidth"],
            ["K", "the kernel"],
        ],
        formulas: [
            ["x̄ = (Σ xᵢ) / n", "the mean: add the scores and divide by how many."],
            ["m₂ = Σ (xᵢ − x̄)² / n", "the second moment: an average of squared deviations, a number for spread."],
            ["s² = Σ (xᵢ − x̄)² / (n − 1)", "the sample variance. Dividing by n − 1 instead of n corrects for using the sample mean."],
            ["s = √(s²)", "the sample standard deviation, the square root of the sample variance."],
            ["skew = (1/n) Σ ((xᵢ − x̄) / σ)³", "average cubed deviation, after scaling by the spread. Positive when the long tail is on the right."],
            ["IQR = Q₃ − Q₁", "the interquartile range, the width of the middle half."],
            ["f̂(x) = (1/(n h)) Σ K((x − xᵢ) / h)", "the smooth density at x: average a kernel placed on every point."],
        ],
    },
    {
        file: "book/chapter-2.html",
        title: "Chapter 2 – Probability & sampling",
        terms: [
            { term: "parameter", pattern: "\\bparameters?\\b", flags: "i", definition: "A parameter is a fixed rule of the process." },
            { term: "random variable", pattern: "random variables?", flags: "i", definition: "A random variable turns that outcome into a number." },
            { term: "distribution", pattern: "\\bdistributions?\\b", flags: "i", definition: "The distribution is the pattern of those numbers." },
            { term: "inference", pattern: "\\binference\\b", flags: "i", definition: "Inference uses the sample to say something about the parameter you cannot see." },
            { term: "normal distribution", pattern: "normal distributions?", flags: "i", definition: "The normal distribution is one such curve, fixed by a center and a spread." },
            { term: "Bernoulli trial", pattern: "Bernoulli trials?", flags: "i", definition: "A coin toss is a Bernoulli trial: two outcomes, the same chance of heads every time, and no memory of the tosses before it." },
            { term: "binomial", pattern: "\\bbinomial\\b", flags: "i", definition: "Count the heads in n tosses and that count is binomial, the sum of those trials." },
            { term: "Poisson process", pattern: "Poisson process", flags: "i", definition: "A Poisson process fixes a stretch of time and counts arrivals that have no memory of one another." },
            { term: "standard error", pattern: "standard errors?", flags: "i", definition: "The spread of those means is the standard error, σ / √n, so a larger sample pulls them in tighter." },
            { term: "central limit theorem", pattern: "central limit theorem", flags: "i", definition: "As each sample gets larger, that distribution of means settles toward a normal curve, whatever shape the raw observations had. The central limit theorem is that statement about means." },
            { term: "chi-square", pattern: "chi-square", flags: "i", definition: "Square independent standard normal draws and add them up; the sum follows a chi-square distribution, the usual sampling model for a variance." },
            { term: "confidence interval", pattern: "confidence intervals?", flags: "i", definition: "A confidence interval is a range computed from a sample. In the target analogy the unknown value stays fixed and each interval is a shot, so the stated percentage describes the procedure over many samples — not the chance that this one interval covers that value." },
            { term: "goodness-of-fit", pattern: "goodness-of-fit", flags: "i", definition: "Pearson’s goodness-of-fit test compares observed counts with the counts a stated model expects." },
            { term: "test of independence", pattern: "test of independence", flags: "i", definition: "A test of independence builds those expected counts from the sample’s own row and column totals." },
        ],
        symbols: [
            ["X", "a random variable turns an outcome into a number"],
            ["Ω", "the set of outcomes"],
            ["ℝ", "the real numbers"],
            ["μ", "the center"],
            ["σ", "the spread"],
            ["E[X]", "the expected value, the long-run average"],
            ["p", "the chance of success"],
            ["n", "how many trials"],
            ["λ", "the Poisson mean"],
            ["X̄", "the sample mean"],
            ["SE", "the standard error: how widely those means spread"],
            ["ν", "how many squares"],
            ["α", "the share that miss"],
            ["Oᵢ", "the observed count"],
            ["Eᵢ", "the expected count"],
            ["df", "degrees of freedom"],
            ["k", "how many categories"],
        ],
        formulas: [
            ["X : Ω → ℝ", "a random variable turns an outcome into a number."],
            ["f(x) = (1 / (σ√(2π))) exp(−(x − μ)² / (2σ²))", "the height of the normal curve at x."],
            ["P(X = k) = C(n, k) · pᵏ · (1 − p)ⁿ⁻ᵏ", "the chance of exactly k successes."],
            ["N(t) ~ Poisson(λt)", "the number of arrivals in a window of length t."],
            ["P(N(t) = k) = e<sup>−λt</sup> (λt)<sup>k</sup> / k!", "the chance of exactly k arrivals."],
            ["SE = σ / √n", "the standard error: how widely those means spread."],
            ["X̄ ≈ N(μ, σ²/n) for large n", "the distribution of the sample mean is about normal."],
            ["χ²<sub>ν</sub> = Z₁² + … + Z<sub>ν</sub>²", "a chi-square value is this sum of squared standard normals."],
            ["CI = X̄ ± z* · (σ / √n)", "an interval around the sample mean."],
            ["χ² = Σ (Oᵢ − Eᵢ)² / Eᵢ", "observed counts against the counts a model expects, added up."],
            ["E = (row total × column total) / n", "expected counts built from the sample’s own margins."],
        ],
    },
    {
        file: "book/chapter-3.html",
        title: "Chapter 3 – Comparing means",
        terms: [
            { term: "z curve", pattern: "z curve", flags: "i", definition: "When a mean is compared against a known standard deviation, a z curve is the usual reference." },
            { term: "t distribution", pattern: "t distribution", flags: "i", definition: "Those tails are heavier still in a small sample; that wider curve is the t distribution, and it is the reference you will use for the two comparisons that follow." },
            { term: "independent-samples t-test", pattern: "independent-samples t-test", flags: "i", definition: "An independent-samples t-test asks whether the two group means differ by more than you would expect from the spread within the groups, using a t curve whose standard error combines those two spreads." },
            { term: "paired design", pattern: "paired design", flags: "i", definition: "In a paired design, the two scores from each person become one difference." },
            { term: "power", pattern: "\\bpower\\b", flags: "i", definition: "Power is the chance of detecting an effect that is really there: the share of that alternative distribution that lands beyond the null cutoff." },
            { term: "null", pattern: "\\bnull\\b", flags: "i", definition: "H₀ is the null, no effect, and H₁ is the alternative, a real effect." },
            { term: "ANOVA", pattern: "\\bANOVA\\b", definition: "ANOVA asks the same kind of question when there may be more than two means: is the variation among group means large relative to the variation left inside groups?" },
            { term: "interaction", pattern: "\\binteractions?\\b", flags: "i", definition: "the interaction is the pattern that appears only in the combination." },
            { term: "residual", pattern: "\\bresiduals?\\b", flags: "i", definition: "Those lines and planes leave a residual, the part the fit does not explain" },
        ],
        symbols: [
            ["X̄", "the sample mean"],
            ["μ", "the population mean"],
            ["σ", "the known standard deviation"],
            ["s", "the sample standard deviation"],
            ["n", "the sample size"],
            ["SE", "the standard error of their difference"],
            ["s<sub>p</sub>²", "the pooled variance"],
            ["d̄", "the mean difference"],
            ["H₀", "the null, no effect"],
            ["H₁", "the alternative, a real effect"],
            ["MS", "a sum of squares divided by its degrees of freedom"],
            ["F", "the ratio of the mean squares"],
        ],
        formulas: [
            ["z = (X̄ − μ) / (σ / √n)", "a sample mean compared with a known spread."],
            ["t = (X̄ − μ) / (s / √n)", "the same comparison when the spread is estimated from the sample, so the tails are heavier."],
            ["t = (X̄₁ − X̄₂) / SE", "how far the two means stand apart, in standard errors."],
            ["s<sub>p</sub>² = ((n₁ − 1) s₁² + (n₂ − 1) s₂²) / (n₁ + n₂ − 2)", "the pooled variance, the two group spreads combined."],
            ["t = d̄ / (s<sub>d</sub> / √n), with μ₀ = 0", "the mean change set against a t curve, for a hypothesised change of zero."],
            ["power = P(reject H₀ | H₁ true)", "the chance of detecting an effect that is really there."],
            ["α = P(reject H₀ | H₀ true)", "the chance of a false detection when there is no effect."],
            ["F = MS<sub>between</sub> / MS<sub>within</sub>", "variation among the means, relative to variation inside the groups."],
            ["SS<sub>total</sub> = SS<sub>A</sub> + SS<sub>B</sub> + SS<sub>AB</sub> + SS<sub>error</sub>", "the total sum of squares splits into factor A, factor B, their interaction, and error."],
            ["Z = b₀ + b₁(Factor 1) + e", "one line for separate groups."],
        ],
    },
    {
        file: "book/chapter-4.html",
        title: "Chapter 4 – Association",
        terms: [
            { term: "covariance", pattern: "\\bcovariance\\b", flags: "i", definition: "Covariance records that shared movement in the units of both variables" },
            { term: "correlation", pattern: "\\bcorrelations?\\b", flags: "i", definition: "dividing by the two standard deviations turns the record into a correlation on a scale from negative one to one." },
            { term: "ordinary least squares", pattern: "ordinary least squares", flags: "i", definition: "Ordinary least squares chooses the intercept and the slope that make the squared vertical gaps as small as they can be." },
            { term: "error sum of squares", pattern: "error sum of squares", flags: "i", definition: "That minimum is the error sum of squares." },
            { term: "sum of squares", pattern: "sums? of squares", flags: "i", definition: "Sum of squares is simply another way to measure deviation — the same idea as variance, kept as a total rather than an average." },
            { term: "R²", pattern: "R²", definition: "That square is the same kind of share the linear model calls R²: the proportion of variance in one variable that a straight-line relationship with the other accounts for." },
            { term: "analysis of covariance", pattern: "analysis of covariance", flags: "i", definition: "Coding one predictor as 0 or 1 turns the same equation into an analysis of covariance: one slope for each group, and b₃ is the difference between those slopes." },
        ],
        symbols: [
            ["x̄, ȳ", "the two means"],
            ["s<sub>x</sub>, s<sub>y</sub>", "the two standard deviations"],
            ["r", "the correlation"],
            ["b₀", "the intercept"],
            ["b₁", "the slope"],
            ["SST", "the total"],
            ["SSR", "the regression sum of squares"],
            ["SSE", "the error sum of squares"],
            ["SSM", "the model sum of squares"],
            ["R²", "the share of the total that the line accounts for"],
            ["Cov", "the covariance"],
            ["SP", "the sum of products of the paired deviations"],
        ],
        formulas: [
            ["cov(X, Y) = Σ (xᵢ − x̄)(yᵢ − ȳ) / (n − 1)", "shared movement, in the units of both variables."],
            ["r = cov(X, Y) / (s<sub>x</sub> s<sub>y</sub>)", "that shared movement on a scale from −1 to 1."],
            ["β̂₁ = Σ (xᵢ − x̄)(yᵢ − ȳ) / Σ (xᵢ − x̄)²", "the slope that makes those squared gaps as small as they can be."],
            ["SST = SSR + SSE", "the total sum of squares splits into the part the line accounts for and the part left over."],
            ["R² = SSR / SST", "the share of the total that the line accounts for."],
            ["Ŷ = b₀ + b₁X₁ + b₂X₂", "the fitted plane."],
            ["SST = SSM + SSE", "the total is the plane’s share plus the leftover."],
            ["R² = r²", "square the correlation and the result is a share of variance."],
            ["Ŷ = b₀ + b₁D₁ + b₂D₂", "dummy codes for three groups, the same fit as a one-way ANOVA."],
            ["Var(X + Y) = Var(X) + Var(Y) + 2 Cov(X, Y)", "the variance of a sum. A positive covariance widens it."],
        ],
    },
];

function glossSentence(definition) {
    return /[.!?]$/.test(definition) ? definition : `${definition}.`;
}

function esc(value) {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}

function decode(value) {
    return String(value || "")
        .replace(/<[^>]+>/g, "")
        .replace(/&nbsp;/g, " ")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
        .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
        .replace(/\s+/g, " ")
        .trim();
}

function push(blocks, block) {
    blocks.push({ keep: false, breakBefore: false, backMatter: true, ...block });
}

export function backMatterBlocks() {
    const blocks = [];
    push(blocks, {
        kind: "h1",
        dest: "dest-glossary",
        navKind: "back",
        navTitle: GLOSSARY_TITLE,
        runningTitle: GLOSSARY_TITLE,
        keep: true,
        breakBefore: true,
        html: `<h1 class="back-title" id="dest-glossary">${GLOSSARY_TITLE}</h1>`,
    });
    push(blocks, {
        kind: "p",
        html: "<p>Selected terms, grouped under the chapter that introduces them, in that chapter’s wording.</p>",
    });
    for (const chapter of CHAPTERS) {
        push(blocks, {
            kind: "h2",
            keep: true,
            html: `<h2 class="back-chapter">${esc(chapter.title)}</h2>`,
        });
        for (const entry of chapter.terms) {
            push(blocks, {
                kind: "gloss",
                html: `<p class="gloss-item"><span class="gloss-term">${esc(entry.term)}.</span> ${esc(glossSentence(entry.definition))}</p>`,
            });
        }
    }
    push(blocks, {
        kind: "h1",
        dest: "dest-notation",
        navKind: "back",
        navTitle: NOTATION_TITLE,
        runningTitle: NOTATION_TITLE,
        keep: true,
        breakBefore: true,
        html: `<h1 class="back-title" id="dest-notation">${NOTATION_TITLE}</h1>`,
    });
    push(blocks, {
        kind: "p",
        html: "<p>Symbols used in each chapter, and the formulas that chapter turns on.</p>",
    });
    for (const chapter of CHAPTERS) {
        push(blocks, {
            kind: "h2",
            keep: true,
            html: `<h2 class="back-chapter">${esc(chapter.title)}</h2>`,
        });
        push(blocks, { kind: "label", keep: true, html: `<p class="book-label">Symbols</p>` });
        for (const [symbol, meaning] of chapter.symbols) {
            push(blocks, {
                kind: "symbol",
                html: `<p class="symbol-item"><span class="symbol">${symbol}</span><span class="symbol-meaning">${esc(meaning)}</span></p>`,
            });
        }
        push(blocks, { kind: "label", keep: true, html: `<p class="book-label">Formulas</p>` });
        for (const [formula, gloss] of chapter.formulas) {
            push(blocks, {
                kind: "formula-note",
                html: `<div class="formula-note"><span class="formula-text">${formula}</span><span class="formula-gloss">${esc(gloss)}</span></div>`,
            });
        }
    }
    return blocks;
}

function classesOf(raw) {
    const match = /class="([^"]*)"/.exec(raw || "");
    return new Set(match ? match[1].split(/\s+/).filter(Boolean) : []);
}

function badOpen(tag, classes, stack) {
    if (["h1", "h2", "h3", "h4", "script", "button", "svg", "style"].includes(tag)) return true;
    if (
        classes.has("book-label")
        || classes.has("book-subhead")
        || classes.has("connection-formulae")
        || classes.has("connection-formula-line")
        || classes.has("connection-gloss-line")
        || classes.has("connection-symbols-line")
        || classes.has("book-still-name")
        || classes.has("book-still-title")
        || classes.has("book-pane-title")
        || classes.has("book-ref-list")
        || classes.has("book-still")
    ) return true;
    return stack.some((item) => item.bad);
}

/* Text that may carry a first-use italic, and text already wrapped.
   Headings, labels, formula boxes, captions, and references are neither. */
function scanRanges(html) {
    const ranges = [];
    const stack = [];
    const re = /<!--[\s\S]*?-->|<\/([A-Za-z][\w:-]*)\s*>|<([A-Za-z][\w:-]*)\b([^>]*?)(\/?)>|([^<]+)/g;
    let match;
    let inArticle = false;
    while ((match = re.exec(html))) {
        if (match[0].startsWith("<!--")) continue;
        if (match[1]) {
            const name = match[1].toLowerCase();
            while (stack.length && stack[stack.length - 1].tag !== name) stack.pop();
            const closed = stack.pop();
            if (closed && closed.article) inArticle = false;
            continue;
        }
        if (match[2]) {
            const tag = match[2].toLowerCase();
            const classes = classesOf(match[3]);
            const self = match[4] === "/" || VOID.has(tag);
            const article = tag === "article" && classes.has("book-doc");
            const key = tag === "em" && classes.has("key-term");
            const item = {
                tag,
                bad: badOpen(tag, classes, stack),
                article,
                key,
            };
            if (article) inArticle = true;
            if (!self) stack.push(item);
            continue;
        }
        if (!match[5] || !inArticle || !match[5].trim()) continue;
        const key = stack.some((item) => item.key);
        const bad = stack.some((item) => item.bad);
        if (bad && !key) continue;
        ranges.push({
            start: match.index,
            end: match.index + match[5].length,
            kind: key ? "wrapped" : "open",
        });
    }
    return ranges;
}

function firstMatch(html, ranges, consumed, term) {
    const re = new RegExp(term.pattern, term.flags || "");
    for (const range of ranges) {
        const cuts = consumed
            .filter((span) => span[0] < range.end && span[1] > range.start)
            .map((span) => [Math.max(span[0], range.start), Math.min(span[1], range.end)])
            .sort((a, b) => a[0] - b[0]);
        const free = [];
        let cursor = range.start;
        for (const [start, end] of cuts) {
            if (start > cursor) free.push([cursor, start]);
            cursor = Math.max(cursor, end);
        }
        if (cursor < range.end) free.push([cursor, range.end]);
        for (const [start, end] of free) {
            const found = re.exec(html.slice(start, end));
            if (!found) continue;
            const at = start + found.index;
            return { start: at, end: at + found[0].length, kind: range.kind, text: found[0] };
        }
    }
    return null;
}

export function applyKeyTerms(html, terms) {
    const ranges = scanRanges(html);
    const consumed = [];
    const inserts = [];
    const ordered = [...terms].sort((a, b) => b.pattern.length - a.pattern.length);
    for (const term of ordered) {
        const found = firstMatch(html, ranges, consumed, term);
        if (!found) throw new Error(`No first use in the chapter text for “${term.term}”`);
        consumed.push([found.start, found.end]);
        if (found.kind === "open") inserts.push(found);
    }
    inserts.sort((a, b) => b.start - a.start);
    let out = html;
    for (const hit of inserts) {
        out = `${out.slice(0, hit.start)}<em class="key-term">${out.slice(hit.start, hit.end)}</em>${out.slice(hit.end)}`;
    }
    return out;
}

export function previewKeyTerms(html, terms) {
    const marked = applyKeyTerms(html, terms);
    const ranges = scanRanges(marked);
    const consumed = [];
    const ordered = [...terms].sort((a, b) => b.pattern.length - a.pattern.length);
    const rows = [];
    for (const term of ordered) {
        const found = firstMatch(marked, ranges, consumed, term);
        if (!found) throw new Error(`No first use in the chapter text for “${term.term}”`);
        consumed.push([found.start, found.end]);
        const around = marked.slice(Math.max(0, found.start - 45), found.end + 45).replace(/\s+/g, " ");
        rows.push({ term: term.term, kind: found.kind, text: found.text, around });
    }
    return rows;
}

function chapterPlain(root, file) {
    const html = readFileSync(path.join(root, file), "utf8");
    return { html, plain: decode(html) };
}

/* Definitions, symbol lines, and formulas must be passages of the
   chapter that introduces them. First-use italics must already match
   applyKeyTerms, one wrap per glossary term, outside headings, labels,
   formula boxes, and captions. */
export function assertBackMatter(root) {
    const seen = new Set();
    for (const chapter of CHAPTERS) {
        const { html, plain } = chapterPlain(root, chapter.file);
        if (applyKeyTerms(html, chapter.terms) !== html) {
            throw new Error(`First-use italics are missing or out of place in ${chapter.file}`);
        }
        const wrapped = [...html.matchAll(/<em class="key-term">([^<]*)<\/em>/g)].map((match) => match[1]);
        if (wrapped.length !== chapter.terms.length) {
            throw new Error(`${chapter.file}: ${wrapped.length} first-use italics, ${chapter.terms.length} glossary terms`);
        }
        if (/<h[1-3][^>]*>[^<]*<em class="key-term">/.test(html)) {
            throw new Error(`${chapter.file}: a key term is italicised in a heading`);
        }
        for (const entry of chapter.terms) {
            if (!plain.includes(entry.definition)) {
                throw new Error(`${chapter.file}: definition is not in the chapter text: ${entry.definition}`);
            }
            if (seen.has(entry.term)) throw new Error(`Duplicate glossary term ${entry.term}`);
            seen.add(entry.term);
        }
        for (const [symbol, meaning] of chapter.symbols) {
            if (!plain.includes(decode(meaning))) {
                throw new Error(`${chapter.file}: symbol meaning is not in the chapter text: ${meaning}`);
            }
            if (!symbol.trim()) throw new Error(`${chapter.file}: empty symbol`);
        }
        for (const [formula, gloss] of chapter.formulas) {
            const formulaText = decode(formula);
            if (!plain.includes(formulaText)) {
                throw new Error(`${chapter.file}: formula is not in the chapter text: ${formulaText}`);
            }
            if (!plain.includes(gloss)) {
                throw new Error(`${chapter.file}: formula gloss is not in the chapter text: ${gloss}`);
            }
        }
    }
    const intro = readFileSync(path.join(root, "book/index.html"), "utf8");
    if (intro.includes("key-term") || intro.includes("dest-glossary") || intro.includes("dest-notation")) {
        throw new Error("The introduction carries glossary markup");
    }
}
