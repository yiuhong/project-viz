/*
 * Rebuild the 6×9 draft PDF from the live Book view, the locked cover,
 * and the approved front matter.
 *
 *   node book/pdf/build.mjs
 *
 * Writes book/visual-demonstrations.pdf.
 * Every chapter sequence is one figure, marked in the chapter HTML,
 * with the PNGs in book/stills/. A second view is panels (a) and (b)
 * of that figure. Refresh with: node book/pdf/capture_extras.mjs chapter-1
 * or node book/pdf/capture_extras.mjs chapters
 */
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { serve, withChrome } from "./chrome.mjs";
import { assertBackMatter, backMatterBlocks } from "./back-matter.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const BUILD = path.join(HERE, "build");
const PDF_PATH = path.join(ROOT, "book", "visual-demonstrations.pdf");
const BOOK_TITLE = "Visual Demonstrations of Statistical Concepts";

const CHAPTERS = [
    "book/index.html",
    "book/chapter-1.html",
    "book/chapter-2.html",
    "book/chapter-3.html",
    "book/chapter-4.html",
    "book/chapter-5.html",
    "book/chapter-6.html",
    "book/chapter-7.html",
    "book/chapter-8.html",
    "book/chapter-9.html",
    "book/chapter-10.html",
    "book/chapter-11.html",
];

const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"]);

function parseAttrs(raw) {
    const attrs = {};
    const re = /([:@\w-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
    let match;
    while ((match = re.exec(raw))) {
        attrs[match[1].toLowerCase()] = match[2] ?? match[3] ?? match[4] ?? "";
    }
    return attrs;
}

function parseNodes(html) {
    const roots = [];
    const stack = [{ children: roots }];
    const re = /<!--[\s\S]*?-->|<!DOCTYPE[^>]*>|<\/([A-Za-z][\w:-]*)\s*>|<([A-Za-z][\w:-]*)\b([^>]*?)(\/?)>|([^<]+)/g;
    let match;
    while ((match = re.exec(html))) {
        if (match[0].startsWith("<!--") || match[0].startsWith("<!")) continue;
        if (match[1]) {
            const name = match[1].toLowerCase();
            while (stack.length > 1 && stack[stack.length - 1].tag !== name) stack.pop();
            if (stack.length > 1) {
                const node = stack.pop();
                node.closeStart = match.index;
                node.end = match.index + match[0].length;
            }
            continue;
        }
        if (match[2]) {
            const tag = match[2].toLowerCase();
            const node = {
                tag,
                attrs: parseAttrs(match[3] || ""),
                children: [],
                start: match.index,
                openEnd: match.index + match[0].length,
            };
            stack[stack.length - 1].children.push(node);
            const self = VOID.has(tag) || match[4] === "/";
            if (self) {
                node.closeStart = node.openEnd;
                node.end = node.openEnd;
            } else {
                stack.push(node);
            }
            continue;
        }
        if (match[5] && match[5].trim()) {
            stack[stack.length - 1].children.push({ text: match[5] });
        }
    }
    return roots;
}

function classes(node) {
    return new Set(String(node.attrs?.class || "").split(/\s+/).filter(Boolean));
}

/* Book view still uses the live chapter HTML. The draft PDF prints the
   chosen demonstration name, including the Chapter 6 heading, the
   figure caption, and the list of demonstrations. The page URL stays
   statistics/moderation_pitfalls_lab.html. */
function pdfPrintText(value) {
    return String(value || "").replaceAll("Moderation Pitfalls Lab", "When a Moderation Test Misleads");
}

function decode(value) {
    return pdfPrintText(String(value || "")
        .replace(/<[^>]+>/g, "")
        .replace(/&nbsp;/g, " ")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
        .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
        .replace(/\s+/g, " ")
        .trim());
}

function textOf(node) {
    if (!node) return "";
    if (node.text) return node.text;
    return (node.children || []).map(textOf).join("");
}

function plain(node) {
    return decode(textOf(node));
}

function sliceInner(html, node) {
    if (!node || node.closeStart == null) return "";
    return forPrint(html.slice(node.openEnd, node.closeStart));
}

/* Book view and the PDF share the chapter HTML. A span.book-only
   stays on the website. A span.pdf-only is the wording this PDF
   prints in its place. Book view hides that span.
   The cover thumbnail is in the contents rail, which this walk
   does not read. A book-cover-thumb that lands in the article is
   skipped, and the introduction check rejects it in a printed block. */
function forPrint(html) {
    return pdfPrintText(html
        .replace(/<span\b[^>]*\bclass="book-only"[^>]*>[\s\S]*?<\/span>/g, "")
        .replace(/<span\b[^>]*\bclass="pdf-only"[^>]*>([\s\S]*?)<\/span>/g, "$1"));
}

function findChild(node, tag, className) {
    return (node.children || []).find((child) => child.tag === tag && (!className || classes(child).has(className)));
}

function findImg(node, skipSubfig) {
    if (!node || node.text) return null;
    if (skipSubfig && node.tag === "figure" && classes(node).has("book-subfig")) return null;
    if (node.tag === "img") return node;
    for (const child of node.children || []) {
        const found = findImg(child, skipSubfig);
        if (found) return found;
    }
    return null;
}

function findAll(node, predicate, out = []) {
    if (!node || node.text) return out;
    if (predicate(node)) out.push(node);
    for (const child of node.children || []) findAll(child, predicate, out);
    return out;
}

function esc(value) {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}

const DEMO_SITE = "https://yiuhong.github.io/project-viz/";

function liveDemoUrl(dataDemo) {
    const rel = String(dataDemo || "").replace(/^\.\.\//, "");
    if (!/^statistics\/[A-Za-z0-9_.-]+\.html$/.test(rel)) {
        throw new Error(`Unexpected demonstration path: ${dataDemo}`);
    }
    if (!existsSync(path.join(ROOT, rel))) {
        throw new Error(`Demonstration page is not in the repo: ${rel}`);
    }
    return `${DEMO_SITE}${rel}`;
}

function captionMarkup(figure) {
    if (!figure.href) return esc(figure.caption);
    const id = `Figure ${figure.number}`;
    const rest = figure.caption.slice(id.length);
    if (!figure.number || !rest.startsWith(".")) {
        throw new Error(`Caption does not open with the figure identifier: ${figure.caption}`);
    }
    return `<a class="caption-id" href="${esc(figure.href)}">${esc(id)}</a>${esc(rest)}`;
}

function captionFor(number, title, subhead, letter, label) {
    if (letter) {
        const text = label.endsWith(".") ? label : `${label}.`;
        return `Figure ${number}${letter}. ${text}`;
    }
    const sub = subhead ? (subhead.endsWith(".") ? subhead : `${subhead}.`) : "";
    return sub ? `Figure ${number}. ${title}. ${sub}` : `Figure ${number}. ${title}.`;
}

/* Suggested answers is a Book view page and the last PDF back-matter
   section. An h2 is a chapter. An h3.back-section is that chapter’s
   section. An h3.book-check-title is one Check, and the two
   p.answer-item children are (a) and (b). A later chapter is another
   h2 in book/suggested-answers.html, then its sections and checks. */
function answersBlocks() {
    const file = "book/suggested-answers.html";
    const html = readFileSync(path.join(ROOT, file), "utf8");
    const article = findArticle(html);
    if (!article) throw new Error(`${file}: no book article`);
    const blocks = [];
    walkAnswers(article.children, html, blocks);
    const ids = [];
    for (const block of blocks) {
        const found = /id="(check-\d+(?:-\d+)?)"/.exec(block.html);
        if (found) ids.push(found[1]);
    }
    const expect = expectedCheckAnchors();
    if (ids.join(",") !== expect.join(",")) {
        throw new Error(`Suggested answers checks are ${ids.join(", ")}, expected ${expect.join(", ")}`);
    }
    const answers = blocks.filter((block) => block.kind === "answer");
    if (answers.length !== expect.length * 2) {
        throw new Error(`Suggested answers has ${answers.length} answers, expected ${expect.length * 2}`);
    }
    if (blocks.some((block) => block.html.includes("key-term"))) {
        throw new Error("Suggested answers italicises a glossary term");
    }
    const counts = [9, 17, 13, 3, 2, 6, 3, 1, 8, 2, 4];
    counts.forEach((count, chapterIndex) => {
        const chapter = chapterIndex + 1;
        const file = readFileSync(path.join(ROOT, `book/chapter-${chapter}.html`), "utf8");
        if ((file.match(/book-check-pointer/g) || []).length !== count) {
            throw new Error(`Chapter ${chapter} does not have one pointer under each check`);
        }
        if ((file.match(/<h2>Chapter wrap<\/h2>/g) || []).length !== 1) {
            throw new Error(`Chapter ${chapter} is missing its chapter wrap`);
        }
        for (let index = 1; index <= count; index += 1) {
            const anchor = chapter === 1 ? `check-${index}` : `check-${chapter}-${index}`;
            if (!file.includes(`<p class="book-check-title">Check ${index}</p>`)) {
                throw new Error(`Chapter ${chapter} is missing Check ${index}`);
            }
            if (!file.includes(`href="suggested-answers.html#${anchor}"`) || !file.includes(`href="#${anchor}"`)) {
                throw new Error(`Chapter ${chapter} Check ${index} does not link to ${anchor}`);
            }
        }
    });
    return blocks;
}

function expectedCheckAnchors() {
    const counts = [9, 17, 13, 3, 2, 6, 3, 1, 8, 2, 4];
    const ids = [];
    counts.forEach((count, chapterIndex) => {
        const chapter = chapterIndex + 1;
        for (let index = 1; index <= count; index += 1) {
            ids.push(chapter === 1 ? `check-${index}` : `check-${chapter}-${index}`);
        }
    });
    return ids;
}

function pushAnswer(blocks, block) {
    blocks.push({ keep: false, breakBefore: false, backMatter: true, ...block });
}

function walkAnswers(nodes, html, blocks) {
    for (const node of nodes || []) {
        if (!node || node.text) continue;
        const cls = classes(node);
        if (node.tag === "header" || node.tag === "section") {
            walkAnswers(node.children, html, blocks);
            continue;
        }
        if (node.tag === "h1") {
            const title = plain(node);
            if (title !== "Suggested answers") throw new Error(`Answers title is “${title}”`);
            pushAnswer(blocks, {
                kind: "h1",
                dest: "dest-answers",
                navKind: "back",
                navTitle: title,
                runningTitle: title,
                keep: true,
                breakBefore: true,
                html: `<h1 class="back-title" id="dest-answers">${esc(title)}</h1>`,
            });
            continue;
        }
        if (node.tag === "h2") {
            const title = plain(node);
            if (!title.startsWith("Chapter ")) throw new Error(`Answers chapter heading is “${title}”`);
            const id = node.attrs.id ? ` id="${esc(node.attrs.id)}"` : "";
            pushAnswer(blocks, {
                kind: "h2",
                keep: true,
                html: `<h2 class="back-chapter"${id}>${esc(title)}</h2>`,
            });
            continue;
        }
        if (node.tag === "h3" && cls.has("back-section")) {
            const id = node.attrs.id ? ` id="${esc(node.attrs.id)}"` : "";
            pushAnswer(blocks, {
                kind: "h3",
                keep: true,
                html: `<h3 class="back-section"${id}>${esc(plain(node))}</h3>`,
            });
            continue;
        }
        if (node.tag === "h3" && cls.has("book-check-title")) {
            const id = node.attrs.id || "";
            if (!/^check-\d+(?:-\d+)?$/.test(id)) throw new Error(`Check heading needs an id: ${plain(node)}`);
            pushAnswer(blocks, {
                kind: "h3",
                keep: true,
                html: `<h3 class="book-check-title" id="${esc(id)}">${esc(plain(node))}</h3>`,
            });
            continue;
        }
        if (node.tag === "p" && cls.has("answer-item")) {
            const text = plain(node);
            if (!/^\([ab]\) /.test(text)) throw new Error(`Answer does not open with (a) or (b): ${text.slice(0, 48)}`);
            pushAnswer(blocks, {
                kind: "answer",
                keep: text.startsWith("(a)"),
                html: `<p class="answer-item">${sliceInner(html, node)}</p>`,
            });
            continue;
        }
        if (node.tag === "p") {
            pushAnswer(blocks, { kind: "p", html: `<p>${sliceInner(html, node)}</p>` });
            continue;
        }
        throw new Error(`Unexpected answers markup <${node.tag}>`);
    }
}

function loadBook(extras) {
    const blocks = [];
    const figures = [];
    for (const file of CHAPTERS) {
        const html = readFileSync(path.join(ROOT, file), "utf8");
        const article = findArticle(html);
        if (!article) throw new Error(`${file}: no book article`);
        walkChildren(article.children, { html, chapterNum: "", sectionIndex: 0, itemIndex: 0, numbered: false, demo: null }, blocks, figures, extras);
    }
    blocks.push(...backMatterBlocks());
    blocks.push(...answersBlocks());
    const nav = blocks.filter((block) => block.navKind && block.dest).map((block) => ({
        title: block.navTitle,
        dest: block.dest,
        kind: block.navKind,
    }));
    return { blocks, figures, nav };
}

function findDescendant(node, predicate) {
    if (!node || node.text) return null;
    if (predicate(node)) return node;
    for (const child of node.children || []) {
        const found = findDescendant(child, predicate);
        if (found) return found;
    }
    return null;
}

function findArticle(html) {
    const nodes = parseNodes(html);
    const htmlNode = nodes.find((node) => node.tag === "html") || { children: nodes };
    return findDescendant(htmlNode, (node) => node.tag === "article" && classes(node).has("book-doc"));
}

function skipWebOnly(node, cls) {
    return cls.has("book-cover-thumb") || (node.tag === "span" && cls.has("book-only"));
}

function walkChildren(nodes, ctx, blocks, figures, extras) {
    for (const node of nodes || []) {
        if (node.text) continue;
        const cls = classes(node);
        if (skipWebOnly(node, cls)) continue;
        if (node.tag === "a" && cls.has("book-selftest")) continue;
        if (node.tag === "script" || node.tag === "button" || node.tag === "svg") continue;
        if (node.tag === "section" && cls.has("viz-pane")) continue;
        if (node.tag === "header") {
            walkFlow(node.children, ctx, blocks, figures, extras);
            continue;
        }
        if (node.tag === "section" && cls.has("book-demo")) {
            walkDemo(node, ctx, blocks, figures, extras);
            continue;
        }
        if (node.tag === "section" && cls.has("book-section")) {
            const id = node.attrs.id || "";
            const previous = ctx.numbered;
            ctx.numbered = Boolean(id) && id !== "chapter-wrap";
            if (ctx.numbered) {
                ctx.sectionIndex += 1;
                ctx.itemIndex = 0;
            }
            walkFlow(node.children, ctx, blocks, figures, extras);
            ctx.numbered = previous;
            continue;
        }
        if (node.tag === "section" && cls.has("book-references")) {
            walkFlow(node.children, ctx, blocks, figures, extras);
            continue;
        }
        walkFlow([node], ctx, blocks, figures, extras);
    }
}

function walkDemo(node, ctx, blocks, figures, extras) {
    ctx.itemIndex += 1;
    const titleNode = findChild(node, "h3");
    const subNode = findChild(node, "p", "book-subhead");
    const title = plain(titleNode);
    const subhead = plain(subNode);
    const number = `${ctx.chapterNum}.${ctx.sectionIndex}.${ctx.itemIndex}`;
    ctx.demo = {
        id: node.attrs.id || "",
        number,
        title,
        subhead,
        chapterTitle: ctx.chapterTitle || "",
    };
    walkFlow(node.children, ctx, blocks, figures, extras);
    ctx.demo = null;
}

function walkFlow(nodes, ctx, blocks, figures, extras) {
    let numberedSectionHeading = ctx.numbered;
    for (const node of nodes || []) {
        if (node.text) continue;
        const cls = classes(node);
        if (skipWebOnly(node, cls)) continue;
        if (node.tag === "a" && cls.has("book-selftest")) continue;
        if (node.tag === "script" || node.tag === "button" || node.tag === "svg") continue;
        if (node.tag === "section" && cls.has("viz-pane")) continue;
        if (node.tag === "section" && (cls.has("book-demo") || cls.has("book-section") || cls.has("book-references"))) {
            walkChildren([node], ctx, blocks, figures, extras);
            continue;
        }
        if (node.tag === "h1") {
            const title = plain(node);
            const chapter = /^Chapter (\d+)/.exec(title);
            if (chapter) {
                ctx.chapterNum = chapter[1];
                ctx.chapterTitle = title;
                /* Chapters 1–3 and 5–10 put the h1 in the header, before any
                   numbered section. Chapter 4's h1 sits inside
                   section#association, which has already taken 4.1.
                   Resetting here would leave that section at 4.0. */
                if (!ctx.numbered) ctx.sectionIndex = 0;
            }
            const dest = chapter ? `dest-chapter-${chapter[1]}` : (title === "Introduction" ? "dest-introduction" : "");
            const navKind = chapter ? "chapter" : (title === "Introduction" ? "intro" : "");
            push(blocks, {
                kind: "h1",
                dest,
                navKind,
                navTitle: title,
                runningTitle: title,
                html: `<h1 class="chapter-title"${dest ? ` id="${dest}"` : ""}>${sliceInner(ctx.html, node)}</h1>`,
                keep: true,
                breakBefore: Boolean(chapter),
            });
            continue;
        }
        if (node.tag === "h2") {
            let inner = sliceInner(ctx.html, node);
            const heading = plain(node);
            let dest = "";
            let navKind = "";
            let navTitle = heading;
            /* book.js numbers the h2 whose words match the section
               title. Chapter learning goals shares Chapter 4's section
               and stays unnumbered on the live page. */
            if (heading === "References" && ctx.chapterNum) {
                dest = `dest-references-${ctx.chapterNum}`;
                navKind = "references";
            } else if (numberedSectionHeading && heading !== "Chapter learning goals") {
                dest = `dest-section-${ctx.chapterNum}-${ctx.sectionIndex}`;
                navTitle = `${ctx.chapterNum}.${ctx.sectionIndex} ${heading}`;
                navKind = "section";
                inner = `${ctx.chapterNum}.${ctx.sectionIndex} ${inner}`;
                numberedSectionHeading = false;
            }
            push(blocks, {
                kind: "h2",
                dest,
                navKind,
                navTitle,
                html: `<h2${dest ? ` id="${dest}"` : ""}>${inner}</h2>`,
                keep: true,
            });
            continue;
        }
        if (node.tag === "h3" && ctx.demo) {
            const dest = `dest-demo-${ctx.demo.number.replace(/\./g, "-")}`;
            push(blocks, {
                kind: "h3",
                dest,
                navKind: "demo",
                navTitle: ctx.demo.title,
                html: `<h3 id="${dest}">${esc(ctx.demo.number)} ${sliceInner(ctx.html, node)}</h3>`,
                keep: true,
            });
            continue;
        }
        if (node.tag === "p" && cls.has("book-part")) {
            const title = plain(node);
            const id = node.attrs.id || "";
            if (!/^part-[a-z0-9-]+$/.test(id)) throw new Error(`Part heading needs an id: ${title}`);
            if (!/^Part \d+ – \S/.test(title)) throw new Error(`Part heading is “${title}”`);
            push(blocks, {
                kind: "part",
                dest: `dest-${id}`,
                navKind: "part",
                navTitle: title,
                html: `<h1 class="part-title" id="dest-${esc(id)}">${esc(title)}</h1>`,
                keep: true,
                breakBefore: true,
            });
            continue;
        }
        if (node.tag === "p" && cls.has("book-subhead")) {
            push(blocks, { kind: "subhead", html: `<p class="book-subhead">${sliceInner(ctx.html, node)}</p>`, keep: true });
            continue;
        }
        if (node.tag === "p" && cls.has("book-label")) {
            push(blocks, { kind: "label", html: `<p class="book-label">${sliceInner(ctx.html, node)}</p>`, keep: true });
            continue;
        }
        if (node.tag === "p" && cls.has("book-check-title")) {
            push(blocks, {
                kind: "check-title",
                html: `<p class="book-check-title">${sliceInner(ctx.html, node)}</p>`,
                keep: true,
            });
            continue;
        }
        if (node.tag === "p" && cls.has("book-check-pointer")) {
            push(blocks, {
                kind: "p",
                html: `<p class="book-check-pointer">${sliceInner(ctx.html, node)}</p>`,
            });
            continue;
        }
        if (node.tag === "div" && cls.has("book-bridge")) {
            push(blocks, { kind: "bridge", html: `<div class="book-bridge">${sliceInner(ctx.html, node)}</div>` });
            continue;
        }
        if (node.tag === "div" && cls.has("book-figure")) {
            emitFigure(node, ctx, blocks, figures, extras);
            continue;
        }
        if (node.tag === "p") {
            push(blocks, { kind: "p", html: `<p>${sliceInner(ctx.html, node)}</p>` });
            continue;
        }
        if (node.tag === "ul" || node.tag === "ol") {
            emitList(node, ctx, blocks);
            continue;
        }
    }
}

function emitList(node, ctx, blocks) {
    const cls = classes(node);
    const items = (node.children || []).filter((child) => child.tag === "li");
    if (node.tag === "ol" && cls.has("book-check")) {
        const letters = "abcdefghijklmnopqrstuvwxyz";
        items.forEach((item, index) => {
            const letter = letters[index];
            if (!letter) throw new Error("A check has more questions than letters");
            push(blocks, {
                kind: "ol",
                html: `<div class="ol-item ol-check"><span class="ol-num">(${letter})</span><div>${sliceInner(ctx.html, item)}</div></div>`,
            });
        });
        return;
    }
    const formula = cls.has("connection-formulae");
    const refs = cls.has("book-ref-list");
    items.forEach((item, index) => {
        const inner = sliceInner(ctx.html, item);
        if (formula) {
            push(blocks, { kind: "formula", html: `<div class="formula-item">${inner}</div>` });
            return;
        }
        if (refs) {
            push(blocks, { kind: "ref", html: `<p class="ref-item">${inner}</p>` });
            return;
        }
        if (node.tag === "ol") {
            push(blocks, {
                kind: "ol",
                html: `<div class="ol-item"><span class="ol-num">${index + 1}.</span><div>${inner}</div></div>`,
            });
            return;
        }
        push(blocks, {
            kind: "ul",
            html: `<div class="ul-item"><span class="ul-mark">•</span><div>${inner}</div></div>`,
        });
    });
}

function bookSrc(src) {
    return src.startsWith("/") ? src : `/book/${src.replace(/^\.\//, "")}`;
}

function panelCaption(number, title, panels) {
    const parts = panels.map((panel) => `(${panel.letter}) ${panel.label}.`).join(" ");
    return `Figure ${number}. ${title}. ${parts}`;
}

function emitFigure(node, ctx, blocks, figures, extras) {
    const img = findImg(node, true);
    if (!img || !ctx.demo) return;
    const button = findDescendant(node, (item) => item.tag === "button" && item.attrs && item.attrs["data-demo"]);
    if (!button) throw new Error(`No demonstration page for ${ctx.demo.id}`);
    const href = liveDemoUrl(button.attrs["data-demo"]);
    const panels = findAll(node, (item) => !item.text && classes(item).has("book-panel"));
    if (panels.length) {
        if (panels.length !== 2) {
            throw new Error(`${ctx.demo.id} has ${panels.length} panels; a figure has two`);
        }
        const specs = panels.map((panel, index) => {
            const letter = panel.attrs["data-panel"] || "";
            const label = panel.attrs["data-panel-label"] || "";
            const expect = index === 0 ? "a" : "b";
            if (letter !== expect) {
                throw new Error(`${ctx.demo.id} panel ${index + 1} is “${letter}”, expected “${expect}”`);
            }
            if (!label || /\.$/.test(label)) {
                throw new Error(`${ctx.demo.id} panel ${letter} needs a label without a final period`);
            }
            const panelImg = findImg(panel, false);
            if (!panelImg) throw new Error(`${ctx.demo.id} panel ${letter} has no image`);
            const panelSrc = panelImg.attrs.src || "";
            const file = path.join(ROOT, "book", panelSrc.replace(/^\.\//, ""));
            if (!existsSync(file)) {
                throw new Error(`Missing panel ${panelSrc}. Run node book/pdf/capture_extras.mjs chapter-1 or chapters`);
            }
            return {
                letter,
                label,
                src: bookSrc(panelSrc),
                width: panelImg.attrs.width || "",
                height: panelImg.attrs.height || "",
            };
        });
        const caption = panelCaption(ctx.demo.number, ctx.demo.title, specs);
        const name = findDescendant(node, (item) => !item.text && classes(item).has("book-still-name"));
        const written = plain(name).replace(/\s+/g, " ").trim();
        if (written !== caption) {
            throw new Error(`${ctx.demo.id} caption is “${written}”, expected “${caption}”`);
        }
        pushPanelFigure(blocks, figures, {
            panels: specs,
            caption,
            number: ctx.demo.number,
            letter: "",
            chapterTitle: ctx.demo.chapterTitle,
            href,
        });
        return;
    }
    const src = img.attrs.src || "";
    const mainCaption = captionFor(ctx.demo.number, ctx.demo.title, ctx.demo.subhead);
    pushFigure(blocks, figures, {
        src: bookSrc(src),
        width: img.attrs.width || "",
        height: img.attrs.height || "",
        caption: mainCaption,
        number: ctx.demo.number,
        letter: "",
        chapterTitle: ctx.demo.chapterTitle,
        href,
    });
    const more = extras[ctx.demo.id] || [];
    for (const extra of more) {
        const file = path.join(HERE, extra.src);
        if (!existsSync(file)) {
            throw new Error(`Missing extra figure ${extra.src}. Run node book/pdf/capture_extras.mjs`);
        }
        pushFigure(blocks, figures, {
            src: `/book/pdf/${extra.src}`,
            width: "",
            height: "",
            caption: captionFor(ctx.demo.number, ctx.demo.title, "", extra.letter, extra.label),
            number: ctx.demo.number,
            letter: extra.letter,
            chapterTitle: ctx.demo.chapterTitle,
        });
    }
}

function pushFigure(blocks, figures, figure) {
    const id = `fig-${figure.number.replace(/\./g, "-")}${figure.letter || ""}`;
    const dims = figure.width && figure.height ? ` width="${esc(figure.width)}" height="${esc(figure.height)}"` : "";
    push(blocks, {
        kind: "figure",
        figureId: id,
        html: `<figure class="book-fig" id="${id}"><img src="${esc(figure.src)}"${dims} alt="${esc(figure.caption)}"><figcaption>${captionMarkup(figure)}</figcaption></figure>`,
    });
    figures.push({ ...figure, id, blockIndex: blocks.length - 1 });
}

/* The text measure, and the tallest a panel picture may be. Both
   match book-print.css (--measure, and the cap this width encodes).
   A stacked pair shares one frame width: the narrower of the two
   widths each still would take on its own. Unequal aspect ratios
   then keep the same left edge and the same right edge. */
const PANEL_MEASURE_IN = 4.2;
const PANEL_MAX_HEIGHT_IN = 3.15;

function panelDisplayWidth(panel) {
    const w = Number(panel.width);
    const h = Number(panel.height);
    if (!w || !h) return PANEL_MEASURE_IN;
    const heightAtMeasure = PANEL_MEASURE_IN * (h / w);
    if (heightAtMeasure <= PANEL_MAX_HEIGHT_IN) return PANEL_MEASURE_IN;
    return PANEL_MAX_HEIGHT_IN * (w / h);
}

/* Two panels, one caption, one list entry. The identifier stays the
   only link. The panel letters are not links and are not figure numbers. */
function pushPanelFigure(blocks, figures, figure) {
    const id = `fig-${figure.number.replace(/\./g, "-")}`;
    const shared = Math.min(...figure.panels.map(panelDisplayWidth));
    const frame = ` style="width:${shared.toFixed(4)}in"`;
    const panels = figure.panels.map((panel) => {
        const dims = panel.width && panel.height ? ` width="${esc(panel.width)}" height="${esc(panel.height)}"` : "";
        return `<div class="fig-panel"><img src="${esc(panel.src)}"${dims} alt=""><p class="fig-panel-tag">(${esc(panel.letter)})</p></div>`;
    }).join("");
    push(blocks, {
        kind: "figure",
        figureId: id,
        html: `<figure class="book-fig fig-panels" id="${id}"><div class="fig-panels-frame"${frame}>${panels}</div><figcaption>${captionMarkup(figure)}</figcaption></figure>`,
    });
    figures.push({ ...figure, id, blockIndex: blocks.length - 1 });
}

function push(blocks, block) {
    blocks.push({ keep: false, breakBefore: false, ...block });
}

const FLUSH_AFTER = new Set(["h1", "h2", "h3", "subhead", "label", "figure"]);

function prepareBlocks(blocks) {
    let prev = null;
    for (const block of blocks) {
        block.flush = block.kind === "p" && (!prev || FLUSH_AFTER.has(prev.kind));
        prev = block;
    }
}

/* Space before a block, in pixels. Consecutive body paragraphs are
   closed up; the first-line indent does that work. Headings, figures,
   lists, and formulas keep space around them. `em` is the body size. */
function spaceBefore(prev, next, em) {
    if (!prev || !next || !em) return 0;
    const p = prev.kind;
    const n = next.kind;
    let factor = 0.4;
    if (p === "p" && n === "p") factor = 0;
    else if (n === "h1") factor = 0;
    else if (n === "h2") factor = 1.15;
    else if (n === "h3") factor = 1.0;
    else if (n === "subhead") factor = 0.05;
    else if (n === "label") factor = 0.72;
    else if (n === "figure") factor = 0.85;
    else if (n === "bridge") factor = 0.8;
    else if (n === "formula") factor = p === "formula" ? 0.4 : 0.55;
    else if (n === "ol" || n === "ul") factor = (p === "ol" || p === "ul") ? 0.18 : (p === "check-title" ? 0.2 : 0.48);
    else if (n === "check-title") factor = 0.16;
    else if (n === "answer") factor = p === "answer" ? 0.28 : 0.36;
    else if (n === "ref") factor = p === "ref" ? 0.34 : 0.6;
    else if (n === "gloss") factor = p === "gloss" ? 0.38 : 0.5;
    else if (n === "symbol") factor = p === "symbol" ? 0.08 : 0.22;
    else if (n === "formula-note") factor = p === "formula-note" ? 0.46 : 0.4;
    else if (n === "p") {
        if (p === "h1" || p === "h2" || p === "h3" || p === "subhead") factor = 0.32;
        else if (p === "label") factor = 0.2;
        else if (p === "figure") factor = 0.7;
        else if (p === "ol" || p === "ul" || p === "formula" || p === "ref" || p === "bridge") factor = 0.48;
        else factor = 0.36;
    }
    return factor * em;
}

function blockHtml(block) {
    let html = block.html;
    if (!block.flush) return html;
    return html.replace(/^<p\b([^>]*)>/, (full, attrs) => {
        if (/\bclass="/.test(attrs)) return `<p${attrs.replace(/class="/, 'class="flush ')}>`;
        return `<p class="flush"${attrs}>`;
    });
}

function withMargin(html, marginTop) {
    if (!(marginTop > 0.4)) return html;
    const value = `margin-top:${marginTop.toFixed(2)}px`;
    return html.replace(/^<([a-z0-9]+)([^>]*)>/i, (full, tag, attrs) => {
        if (/style="/.test(attrs)) return `<${tag}${attrs.replace(/style="/, `style="${value};`)}>`;
        return `<${tag}${attrs} style="${value}">`;
    });
}

function pack(blocks, pageH, gapFor) {
    const gap = typeof gapFor === "function" ? gapFor : (prev) => (prev ? gapFor : 0);
    const pages = [];
    let current = [];
    let used = 0;
    function flush() {
        if (current.length) pages.push(current);
        current = [];
        used = 0;
    }
    function groupHeight(index) {
        let count = 1;
        let height = blocks[index].h;
        while (
            count < 4 &&
            index + count < blocks.length &&
            blocks[index + count - 1].keep &&
            height < pageH * 0.82
        ) {
            height += gap(blocks[index + count - 1], blocks[index + count]) + blocks[index + count].h;
            count += 1;
        }
        return height;
    }
    for (let index = 0; index < blocks.length; index++) {
        const block = blocks[index];
        if (!(block.h > 0)) continue;
        if (block.breakBefore && current.length) flush();
        const prev = current[current.length - 1];
        const leading = prev ? gap(prev, block) : 0;
        if (prev && used + leading + groupHeight(index) > pageH + 1) flush();
        if (block.h > pageH + 1) {
            console.warn(`Block taller than a page (${block.kind}, ${block.h.toFixed(1)}px)`);
        }
        const gapNow = current.length ? gap(current[current.length - 1], block) : 0;
        current.push(block);
        used += gapNow + block.h;
    }
    flush();
    return pages;
}

function contentHeight(page, gap) {
    let used = 0;
    for (let index = 0; index < page.length; index++) {
        used += (index ? gap(page[index - 1], page[index]) : 0) + page[index].h;
    }
    return used;
}

/* A heading left as the last thing on a page is a widow. Move trailing
   keep-blocks onto the next page when that page can take them and is
   not a fresh chapter opening. */
function rescueWidows(pages, pageH, gap) {
    for (let index = 0; index < pages.length - 1; index++) {
        const page = pages[index];
        const next = pages[index + 1];
        if (!next.length || next[0].breakBefore) continue;
        while (page.length && page[page.length - 1].keep) {
            const block = page[page.length - 1];
            if (contentHeight([block, ...next], gap) > pageH + 1) break;
            page.pop();
            next.unshift(block);
        }
        if (!page.length) {
            pages.splice(index, 1);
            index -= 1;
        }
    }
    return pages;
}

function roman(value) {
    const digits = [[10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"]];
    let rest = value;
    let out = "";
    for (const [number, glyph] of digits) {
        while (rest >= number) {
            out += glyph;
            rest -= number;
        }
    }
    return out;
}

function extractArticles(html) {
    const nodes = parseNodes(html);
    const htmlNode = nodes.find((node) => node.tag === "html");
    const body = (htmlNode?.children || []).find((node) => node.tag === "body");
    return (body?.children || []).filter((node) => node.tag === "article").map((node) => html.slice(node.start, node.end));
}

function listBlocks(figures, nav) {
    const chapterDest = new Map(nav.filter((item) => item.kind === "chapter").map((item) => [item.title, item.dest]));
    const blocks = [{
        kind: "h1",
        keep: true,
        html: '<h1 id="dest-figures">List of figures</h1>',
    }];
    let chapter = "";
    for (const figure of figures) {
        if (figure.chapterTitle && figure.chapterTitle !== chapter) {
            chapter = figure.chapterTitle;
            const dest = chapterDest.get(chapter);
            const label = esc(chapter);
            blocks.push({
                kind: "chapter",
                keep: true,
                html: dest
                    ? `<li class="chapter-name"><a class="quiet-link" href="#${dest}">${label}</a></li>`
                    : `<li class="chapter-name">${label}</li>`,
            });
        }
        blocks.push({
            kind: "row",
            figureId: figure.id,
            html: `<li class="figure-row"><a class="quiet-link" href="#${figure.id}"><span class="caption">${esc(figure.caption)}</span><span class="figure-page">00</span></a></li>`,
        });
    }
    return blocks;
}

function fillListPages(pages, figures) {
    const byId = new Map(figures.map((figure) => [figure.id, figure.page]));
    return pages.map((page, index) => {
        const rows = page.filter((block) => block.kind !== "h1").map((block) => {
            if (!block.figureId) return block.html;
            const pageNumber = byId.get(block.figureId);
            return block.html.replace(">00<", `>${pageNumber}<`);
        }).join("");
        const heading = index === 0 ? '<h1 id="dest-figures">List of figures</h1>' : "";
        const label = index === 0 ? "List of figures" : "List of figures, continued";
        return { heading, rows, label };
    });
}

function shell(styles) {
    return `<!DOCTYPE html>
<html lang="en-GB">
<head>
    <meta charset="utf-8">
    <title>Visual Demonstrations of Statistical Concepts</title>
    <link rel="stylesheet" href="/book/pdf/sources/shared.css">
    <link rel="stylesheet" href="/book/pdf/sources/cover.css">
    <link rel="stylesheet" href="/book/pdf/sources/book-print.css">
    ${styles || ""}
    <script src="../../../assets/vendor-loader.js" data-libs="katex" data-katex-auto="dollars"></script>
</head>
<body>
`;
}

/* KaTeX runs from the pinned vendor loader. Measurement and print both
   read the typeset size, so this has to finish, fonts included, first. */
async function typesetMath(cdp) {
    const status = await cdp.evaluate(`(async () => {
        if (typeof renderMathInElement !== "function") {
            return { error: "KaTeX did not load" };
        }
        const options = {
            delimiters: [
                { left: "$$", right: "$$", display: true },
                { left: "$", right: "$", display: false }
            ],
            throwOnError: true
        };
        renderMathInElement(document.body, options);
        if (document.fonts && document.fonts.ready) await document.fonts.ready;
        const unrendered = [...document.querySelectorAll(".connection-formula-line, .formula-text, .symbol")]
            .filter((el) => /\\$/.test(el.textContent) && !el.querySelector(".katex"))
            .map((el) => el.textContent.replace(/\\s+/g, " ").trim().slice(0, 140));
        return {
            katex: document.querySelectorAll(".katex").length,
            errors: document.querySelectorAll(".katex-error").length,
            unrendered,
            leftover: (document.body.innerText || "").includes("$$")
        };
    })()`);
    if (!status || status.error) throw new Error(status && status.error ? status.error : "KaTeX did not report a status");
    if (status.errors) throw new Error(`KaTeX left ${status.errors} errors`);
    if (!status.katex) throw new Error("KaTeX did not typeset any formula");
    if (status.unrendered.length) throw new Error(`Unrendered formula: ${status.unrendered[0]}`);
    if (status.leftover) throw new Error("A display delimiter was left untypeset");
    console.log(`KaTeX formulas: ${status.katex}`);
}

function measureDocument(blocks, list) {
    const body = blocks.map((block, index) => `<div class="block" id="b${index}">${blockHtml(block)}</div>`).join("");
    const rows = list.map((block, index) => {
        if (block.kind === "h1") return `<div class="figures" id="list-h-wrap">${block.html.replace('<h1 id="dest-figures">', '<h1 id="list-h">')}</div>`;
        return `<div class="figures"><ul class="figure-list" id="l${index}">${block.html}</ul></div>`;
    }).join("");
    return `${shell(`<style>
        #list-stack { position: absolute; top: 0; left: 6in; }
        #list-stack .figures { width: var(--measure); }
        /* Each row is measured in its own list, so a chapter name is
           :first-child and would lose the gap it has mid-page. Keep
           that gap in the measurement. A name that actually opens a
           page still prints without it. */
        #list-stack .chapter-name:first-child { padding-top: 0.72em; }
        #col.body-inner {
            position: static;
            overflow: visible;
            width: var(--measure);
            height: auto;
            top: auto;
            right: auto;
            bottom: auto;
            left: auto;
        }
    </style>`)}
<div class="body-page"><div class="body-inner" id="col">${body}</div></div>
<div id="list-stack">${rows}</div>
<div id="sentinel" style="position:absolute;left:-20in;top:0;width:var(--measure);height:calc(var(--page-height) - var(--margin-top) - var(--margin-bottom))"></div>
</body></html>`;
}

function labels(html, className) {
    const found = [];
    const re = new RegExp(`<li class="${className}"[^>]*>([\\s\\S]*?)</li>`, "g");
    let match;
    while ((match = re.exec(html))) found.push(decode(match[1]));
    return found;
}

function assertSameLabels(label, found, expected) {
    if (found.length !== expected.length || found.some((item, index) => item !== expected[index])) {
        const mismatch = found.findIndex((item, index) => item !== expected[index]);
        throw new Error(`${label} do not match the book at ${mismatch}: ${JSON.stringify(found[mismatch])} vs ${JSON.stringify(expected[mismatch])}`);
    }
}

function linkListItems(html, className, dests, cursor) {
    const re = new RegExp(`<li class="${className}"([^>]*)>([\\s\\S]*?)</li>`, "g");
    return html.replace(re, (full, attrs, inner) => {
        if (inner.includes("<a ")) return full;
        const dest = dests[cursor.i++];
        if (!dest) throw new Error(`No destination for .${className}: ${inner.slice(0, 80)}`);
        return `<li class="${className}"${attrs}><a class="quiet-link" href="#${dest}">${inner}</a></li>`;
    });
}

function softBreakUrl(url) {
    /* Break opportunities after / and . so a justified line can take
       part of a web address instead of stretching the words before it. */
    return url.replace(/<wbr>/g, "").replace(/(?<=[^:][/.])/g, "<wbr>");
}

function linkifyUrls(html) {
    return html.replace(/https:\/\/(?:<wbr>|[^\s<"'])+/g, (match, offset, source) => {
        const previous = source[offset - 1];
        if (previous === '"' || previous === "'") return match;
        const trimmed = match.replace(/[).,;]+$/g, "");
        const suffix = match.slice(trimmed.length);
        const href = trimmed.replace(/<wbr>/g, "");
        return `<a class="quiet-link" href="${esc(href)}">${softBreakUrl(trimmed)}</a>${suffix}`;
    });
}

/* A chapter with no demonstrations is not a row in the list of
   demonstrations. A later placeholder chapter would be that case. */
function chaptersWithDemos(nav) {
    const found = [];
    let chapter = null;
    let demos = 0;
    function close() {
        if (chapter && demos) found.push(chapter);
    }
    for (const item of nav) {
        if (item.kind === "chapter") {
            close();
            chapter = item;
            demos = 0;
        } else if (item.kind === "demo") {
            demos += 1;
        }
    }
    close();
    return found;
}

function wireFrontMatter(front, nav) {
    const parts = nav.filter((item) => item.kind === "part");
    const chapters = nav.filter((item) => item.kind === "chapter").map((item) => item.dest);
    const sections = nav.filter((item) => item.kind === "section").map((item) => item.dest);
    const demos = nav.filter((item) => item.kind === "demo").map((item) => item.dest);
    const refs = nav.filter((item) => item.kind === "references").map((item) => item.dest);
    const backs = nav.filter((item) => item.kind === "back").map((item) => item.dest);
    const demoChapters = chaptersWithDemos(nav);
    const intro = nav.find((item) => item.kind === "intro");
    if (!intro) throw new Error("Introduction heading was not found");
    const joined = front.join("\n");
    assertSameLabels("contents parts", labels(joined, "part"), parts.map((item) => item.title));
    assertSameLabels("contents chapters", labels(joined, "chapter"), nav.filter((item) => item.kind === "chapter").map((item) => item.title));
    assertSameLabels("contents sections", labels(joined, "section"), nav.filter((item) => item.kind === "section").map((item) => item.title));
    assertSameLabels("contents back matter", labels(joined, "back"), nav.filter((item) => item.kind === "back").map((item) => item.title));
    assertSameLabels("demonstration chapters", labels(joined, "chapter-name"), demoChapters.map((item) => item.title));
    assertSameLabels("demonstration titles", labels(joined, "demo"), nav.filter((item) => item.kind === "demo").map((item) => item.title));
    const used = {
        front: { i: 0 },
        part: { i: 0 },
        chapter: { i: 0 },
        section: { i: 0 },
        refs: { i: 0 },
        demoChapter: { i: 0 },
        demoSection: { i: 0 },
        demo: { i: 0 },
        back: { i: 0 },
    };
    const linked = front.map((article) => {
        let html = article;
        html = html.replace("<h1>Use of generative AI</h1>", '<h1 id="dest-ai">Use of generative AI</h1>');
        html = html.replace("<h1>Contents</h1>", '<h1 id="dest-contents">Contents</h1>');
        html = html.replace("<h1>List of demonstrations</h1>", '<h1 id="dest-demos">List of demonstrations</h1>');
        html = html.replace("<h1>Preface</h1>", '<h1 id="dest-preface">Preface</h1>');
        html = html.replace("<h1>Acknowledgements</h1>", '<h1 id="dest-acknowledgements">Acknowledgements</h1>');
        html = html.replace("<h1>About the author</h1>", '<h1 id="dest-about-author">About the author</h1>');
        html = html.replace('aria-label="Copyright and citation">', 'aria-label="Copyright and citation"><span id="dest-copyright"></span>');
        html = html.replace('aria-label="Title page">', 'aria-label="Title page"><span id="dest-title"></span>');
        if (html.includes('class="toc"')) {
            html = linkListItems(html, "front", ["dest-ai", "dest-preface", "dest-acknowledgements", "dest-about-author", intro.dest], used.front);
            html = linkListItems(html, "part", parts.map((item) => item.dest), used.part);
            html = linkListItems(html, "chapter", chapters, used.chapter);
            html = linkListItems(html, "section", sections, used.section);
            html = linkListItems(html, "refs", refs, used.refs);
            html = linkListItems(html, "back", backs, used.back);
        }
        if (html.includes('class="demo-list"')) {
            html = linkListItems(html, "chapter-name", demoChapters.map((item) => item.dest), used.demoChapter);
            html = linkListItems(html, "section-name", sections, used.demoSection);
            html = linkListItems(html, "demo", demos, used.demo);
        }
        return html;
    });
    const expect = [
        ["contents front matter", used.front.i, 5],
        ["contents parts", used.part.i, parts.length],
        ["contents chapters", used.chapter.i, chapters.length],
        ["contents sections", used.section.i, sections.length],
        ["contents references", used.refs.i, refs.length],
        ["contents back matter", used.back.i, backs.length],
        ["demonstration chapters", used.demoChapter.i, demoChapters.length],
        ["demonstration sections", used.demoSection.i, sections.length],
        ["demonstrations", used.demo.i, demos.length],
    ];
    for (const [label, got, want] of expect) {
        if (got !== want) throw new Error(`${label}: linked ${got}, expected ${want}`);
    }
    return linked;
}

function runningHead(pageNumber, rectoTitle, folio) {
    const verso = pageNumber % 2 === 0;
    const text = verso ? BOOK_TITLE : (rectoTitle || BOOK_TITLE);
    const side = verso ? "verso" : "recto";
    return `<div class="running-head ${side}"><span class="folio">${esc(String(folio))}</span><span class="running-head-text">${esc(text)}</span></div>`;
}

function addClass(html, className) {
    return html.replace(/^(<article\b[^>]*\bclass=")([^"]*)"/, `$1$2 ${className}"`);
}

function frontKind(html) {
    if (
        html.includes("half-title")
        || html.includes("title-page")
        || html.includes('class="page blank')
        || html.includes(" copyright")
    ) return "display";
    if (/<h1[\s>]/.test(html)) return "opening";
    return "text";
}

function continuationTitle(html) {
    if (html.includes("demo-list") || html.includes("List of demonstrations")) return "List of demonstrations";
    if (html.includes("figure-list") || html.includes("List of figures")) return "List of figures";
    if (html.includes("contents-continued") || html.includes('class="toc"')) return "Contents";
    return BOOK_TITLE;
}

function dressFront(html, pdfPage) {
    const kind = frontKind(html);
    if (kind === "display") return html;
    if (kind === "opening") return addClass(html, "opening");
    const folio = (html.match(/<div class="folio">([^<]*)<\/div>/) || [])[1] || "";
    const stripped = addClass(html.replace(/\s*<div class="folio">[^<]*<\/div>/, ""), "text-page");
    const head = runningHead(pdfPage, continuationTitle(stripped), folio);
    return stripped.replace(/^(<article\b[^>]*>)/, `$1\n${head}`);
}

function renderBody(page, em) {
    return page.map((block, index) => {
        const margin = index ? spaceBefore(page[index - 1], block, em) : 0;
        return withMargin(blockHtml(block), margin);
    }).join("\n");
}

function replaceFolio(article, folio) {
    if (!article.includes('<div class="folio">')) throw new Error("Front-matter page has no folio");
    return article.replace(/<div class="folio">[^<]*<\/div>/, `<div class="folio">${folio}</div>`);
}

function finalDocument(coverHtml, frontHtml, listPages, bodyPages, prefaceRoman, acknowledgementsRoman, aboutAuthorRoman, nav, em) {
    const front = wireFrontMatter(frontHtml, nav).map((article) => {
        if (article.includes('aria-label="Preface"')) return replaceFolio(article, prefaceRoman);
        if (article.includes('aria-label="Acknowledgements"')) return replaceFolio(article, acknowledgementsRoman);
        if (article.includes('aria-label="About the author"')) return replaceFolio(article, aboutAuthorRoman);
        return article;
    });
    const prefaceAt = front.findIndex((article) => article.includes('aria-label="Preface"'));
    if (prefaceAt < 0) throw new Error("Preface page not found in front matter");
    const articles = [coverHtml];
    for (let index = 0; index < front.length; index++) {
        if (index === prefaceAt) {
            listPages.forEach((page, figureIndex) => {
                const opening = figureIndex === 0;
                const pdfPage = articles.length + 1;
                /* The cover is outside the roman sequence, so the folio
                   is one less than the PDF page number. */
                const folio = roman(pdfPage - 1);
                const furniture = opening
                    ? `<div class="folio">${folio}</div>`
                    : runningHead(pdfPage, "List of figures", folio);
                articles.push(`<article class="page interior figures ${opening ? "opening" : "text-page"}" aria-label="${esc(page.label)}">
${page.heading}
<ul class="figure-list">
${page.rows}
</ul>
${furniture}
</article>`);
            });
        }
        articles.push(dressFront(front[index], articles.length + 1));
    }
    let chapterTitle = "";
    let backMatter = false;
    bodyPages.forEach((page, index) => {
        let pageBack = backMatter;
        for (const block of page) {
            if (block.kind === "h1" && block.runningTitle) {
                chapterTitle = block.runningTitle;
                backMatter = Boolean(block.backMatter);
                pageBack = backMatter;
            }
        }
        const pdfPage = articles.length + 1;
        const opening = Boolean(page[0] && (page[0].kind === "h1" || page[0].kind === "part")) && !pageBack;
        const openClass = opening
            ? (page[0].kind === "part" ? " part-open" : " chapter-open")
            : " text-page";
        const folio = String(index + 1);
        const furniture = opening
            ? `<div class="folio">${folio}</div>`
            : runningHead(pdfPage, chapterTitle, folio);
        articles.push(`<article class="page body-page${openClass}" aria-label="Page ${folio}">
${opening ? "" : furniture}
<div class="body-inner">
${renderBody(page, em)}
</div>
${opening ? furniture : ""}
</article>`);
    });
    return linkifyUrls(`${shell()}
${articles.join("\n")}
</body></html>`);
}

function pagesOfDests(html) {
    const destPage = new Map();
    extractArticles(html).forEach((article, index) => {
        for (const match of article.matchAll(/\bid="([^"]+)"/g)) {
            const id = match[1];
            if (destPage.has(id)) throw new Error(`Destination ${id} is printed on more than one page`);
            destPage.set(id, index);
        }
    });
    return destPage;
}

function outlineEntry(title, dest, destPage) {
    const page = destPage.get(dest);
    if (page == null) throw new Error(`No page for outline destination ${dest}`);
    return { title, dest, page, children: [] };
}

function outlineTree(nav, destPage) {
    const items = [];
    let part = null;
    let chapter = null;
    for (const entry of nav) {
        if (entry.kind === "demo") continue;
        const item = outlineEntry(entry.title, entry.dest, destPage);
        if (entry.kind === "back") {
            part = null;
            chapter = null;
            items.push(item);
        } else if (entry.kind === "part") {
            chapter = null;
            part = item;
            items.push(item);
        } else if (entry.kind === "intro") {
            part = null;
            chapter = item;
            items.push(item);
        } else if (entry.kind === "chapter") {
            chapter = item;
            if (part) part.children.push(item);
            else items.push(item);
        } else if (chapter) {
            chapter.children.push(outlineEntry(entry.title, entry.dest, destPage));
        } else {
            items.push(item);
        }
    }
    return items;
}

function assertBackMatterPrint(layout, blocks, figures) {
    if (!layout.glossary) throw new Error("Glossary was not printed");
    if (!layout.notation) throw new Error("Notation and formulas was not printed");
    const glossCount = blocks.filter((block) => block.kind === "gloss").length;
    const symbolCount = blocks.filter((block) => block.kind === "symbol").length;
    const formulaCount = blocks.filter((block) => block.kind === "formula-note").length;
    if (layout.glossTerms !== glossCount) throw new Error(`Printed ${layout.glossTerms} glossary terms, expected ${glossCount}`);
    if (layout.symbolItems !== symbolCount) throw new Error(`Printed ${layout.symbolItems} symbols, expected ${symbolCount}`);
    if (layout.formulaNotes !== formulaCount) throw new Error(`Printed ${layout.formulaNotes} formulas, expected ${formulaCount}`);
    if (layout.backChapters !== 32) throw new Error(`Printed ${layout.backChapters} back-matter chapter groups, expected 32`);
    if (!layout.answers) throw new Error("Suggested answers was not printed");
    const expectPointers = expectedCheckAnchors().map((id) => `#${id}`);
    if (layout.answerItems !== expectPointers.length * 2) {
        throw new Error(`Printed ${layout.answerItems} suggested answers, expected ${expectPointers.length * 2}`);
    }
    if (layout.answerChecks !== expectPointers.length) {
        throw new Error(`Printed ${layout.answerChecks} checks in Suggested answers, expected ${expectPointers.length}`);
    }
    if (layout.chapterChecks !== expectPointers.length) {
        throw new Error(`Printed ${layout.chapterChecks} checks in the chapters, expected ${expectPointers.length}`);
    }
    if (!layout.pointers || layout.pointers.join(",") !== expectPointers.join(",")) {
        throw new Error(`Check pointers are ${(layout.pointers || []).join(", ")}`);
    }
    if (!layout.answerIds || layout.answerIds.join(",") !== expectPointers.map((href) => href.slice(1)).join(",")) {
        throw new Error(`Suggested answers anchors are ${(layout.answerIds || []).join(", ")}`);
    }
    if (layout.citationHits < 2) throw new Error("Copyright page no longer cites version 0.1.17 for the book and the library");
    if (layout.letteredCaptionLinks) throw new Error("A lettered figure caption is linked");
    if (layout.proseFigureLinks) throw new Error("An in-text Figure reference is a link");
    const linked = figures.filter((figure) => figure.href);
    if (!linked.length || linked.length !== figures.filter((figure) => !figure.letter).length) {
        throw new Error("A main figure has no demonstration link");
    }
    if (layout.captionLinks.length !== linked.length) {
        throw new Error(`Printed ${layout.captionLinks.length} caption links, expected ${linked.length}`);
    }
    linked.forEach((figure, index) => {
        const link = layout.captionLinks[index];
        const identifier = `Figure ${figure.number}`;
        if (link.href !== figure.href || link.text !== identifier) {
            throw new Error(`Caption link ${index + 1} is “${link.text}” → ${link.href}, expected “${identifier}”`);
        }
        if (!link.periodOutside) throw new Error(`The period after ${identifier} is inside the link`);
        if (link.color !== "rgb(0, 0, 0)") throw new Error(`Caption link is not the caption ink (${link.color})`);
        if (link.style !== "italic") throw new Error(`Caption link is ${link.style}, not the caption italic`);
        if (link.weight !== "400" && link.weight !== "normal") throw new Error(`Caption link weight is ${link.weight}`);
        if (link.decoration !== "underline") throw new Error(`Caption link is not underlined (${link.decoration})`);
        if (link.decorationColor !== "rgb(0, 0, 0)") throw new Error(`Caption underline is ${link.decorationColor}`);
        if (!(link.thickness > 0.5 && link.thickness < 0.85)) {
            throw new Error(`Caption underline is not a thin rule (${link.thickness}px)`);
        }
        if (link.skip !== "none") throw new Error(`Caption underline skips ink (${link.skip})`);
        /* Crimson Text italic puts the top of its underline 125/1024 em
           below the baseline. text-underline-offset is added to that,
           and the stroke is centered on the result. Chrome’s print
           snaps that position: 0.30em is the step that leaves a gap
           under the italic g, and a smaller offset still meets the tail. */
        if (!(link.offsetEm >= 0.29)) {
            throw new Error(`Caption underline offset does not clear the italic descender (${link.offsetEm}em)`);
        }
        if (!(link.gap >= 0.6)) {
            throw new Error(`Caption underline does not clear the italic descender (gap ${link.gap}px)`);
        }
        if (/click here|^here$/i.test(link.text)) throw new Error("Caption link uses UI copy");
    });
    const unmarked = layout.unmarkedLinks;
    for (const [name, count] of Object.entries(unmarked.counts)) {
        if (!count) throw new Error(`No ${name} links were printed to check`);
    }
    if (unmarked.faults.length) {
        const fault = unmarked.faults[0];
        throw new Error(`A ${fault.name} link is marked (${fault.deco}, ${fault.color}): ${fault.text}`);
    }
    if (!layout.keyTerms.length) throw new Error("No first-use italics were printed");
    for (const term of layout.keyTerms) {
        if (term.style !== "italic") throw new Error(`A key term is ${term.style}`);
        if (term.weight !== "400" && term.weight !== "normal") throw new Error(`A key term is weight ${term.weight}`);
        if (term.bad) throw new Error("A key term is italicised in a heading, learning goals, label, caption, or formula");
    }
    for (const kind of ["glossary", "notation", "answers"]) {
        const pages = layout.pages.filter((page) => page.back === kind);
        if (!pages.length) throw new Error(`No ${kind} page was printed`);
        const title = kind === "glossary" ? "Glossary" : kind === "notation" ? "Notation and formulas" : "Suggested answers";
        for (const page of pages) {
            if (!page.side) throw new Error(`${title} page ${page.index + 1} has no running head`);
            const want = page.side.includes("verso") ? BOOK_TITLE : title;
            if (page.head !== want) throw new Error(`Running head on page ${page.index + 1} is “${page.head}”, expected “${want}”`);
        }
    }
    if (layout.pages.some((page) => page.back === "mixed")) throw new Error("Back-matter sections share a page");
    if (layout.wideNotation && layout.wideNotation.length) {
        throw new Error(`Notation overflows the measure: ${layout.wideNotation.join(" | ")}`);
    }
    const preface = layout.preface;
    if (!preface) throw new Error("Preface page was not printed");
    if (preface.head) throw new Error("Preface opening has a running head");
    if (!preface.opening) throw new Error("Preface opening is not treated as a front-matter opening");
    if (!/^[ivx]+$/.test(preface.folio)) throw new Error(`Preface folio is not roman (${preface.folio})`);
    if (preface.toc !== "Preface") throw new Error("Contents does not link to the Preface");
    const prefaceText = [
        "From my learning and teaching experience in psychology, it is clear that understanding statistical concepts is challenging.",
        "Statistics is often taught as part of programmes in psychology and social sciences, yet it is covered in only a few courses.",
        "I have also found that visualisations are often effective in making complicated ideas intuitive.",
    ];
    for (const sentence of prefaceText) {
        if (!preface.text.includes(sentence)) throw new Error(`Preface is missing the author’s sentence: ${sentence.slice(0, 48)}`);
    }
    if (preface.text.includes("part of psychology programmes")) throw new Error("The preface still says psychology programmes alone");
    if (preface.text.includes("draft for Yiu Hong Ko")) throw new Error("The draft preface banner is still printed");
    const acknowledgements = layout.acknowledgements;
    if (!acknowledgements) throw new Error("Acknowledgements page was not printed");
    if (acknowledgements.head) throw new Error("Acknowledgements opening has a running head");
    if (!acknowledgements.opening) throw new Error("Acknowledgements opening is not treated as a front-matter opening");
    if (!/^[ivx]+$/.test(acknowledgements.folio)) {
        throw new Error(`Acknowledgements folio is not roman (${acknowledgements.folio})`);
    }
    if (deroman(acknowledgements.folio) !== deroman(preface.folio) + 1) {
        throw new Error(`Acknowledgements folio ${acknowledgements.folio} does not follow the preface folio ${preface.folio}`);
    }
    if (acknowledgements.heading !== "Acknowledgements") {
        throw new Error(`Acknowledgements heading is “${acknowledgements.heading}”`);
    }
    const sentence = "I would like to thank all contributors, and my students, for the valuable feedback they have given me.";
    if (acknowledgements.paragraphs !== 1) {
        throw new Error(`Acknowledgements has ${acknowledgements.paragraphs} paragraphs`);
    }
    if (acknowledgements.paragraph !== sentence) {
        throw new Error("Acknowledgements paragraph is not the author’s sentence");
    }
    if (parseFloat(acknowledgements.indent) !== 0) {
        throw new Error(`Acknowledgements first paragraph is indented (${acknowledgements.indent})`);
    }
    const fronts = acknowledgements.fronts;
    const prefaceAt = fronts.indexOf("Preface");
    const acknowledgementsAt = fronts.indexOf("Acknowledgements");
    const aboutAt = fronts.indexOf("About the author");
    const introductionAt = fronts.indexOf("Introduction");
    if (prefaceAt < 0 || acknowledgementsAt !== prefaceAt + 1) {
        throw new Error(`Contents does not list Acknowledgements after Preface (${fronts.join(" | ")})`);
    }
    if (aboutAt !== acknowledgementsAt + 1 || introductionAt !== aboutAt + 1) {
        throw new Error(`Contents does not list About the author after Acknowledgements (${fronts.join(" | ")})`);
    }
    const about = layout.aboutAuthor;
    if (!about) throw new Error("About the author page was not printed");
    if (about.head) throw new Error("About the author opening has a running head");
    if (!about.opening) throw new Error("About the author opening is not treated as a front-matter opening");
    if (!/^[ivx]+$/.test(about.folio)) {
        throw new Error(`About the author folio is not roman (${about.folio})`);
    }
    if (deroman(about.folio) !== deroman(acknowledgements.folio) + 1) {
        throw new Error(`About the author folio ${about.folio} does not follow the acknowledgements folio ${acknowledgements.folio}`);
    }
    if (about.heading !== "About the author") {
        throw new Error(`About the author heading is “${about.heading}”`);
    }
    const aboutParagraphs = [
        "Yiu Hong Ko is an Assistant Lecturer in the Department of Social Sciences at Hong Kong Metropolitan University. He received his BSSc in Social Work from the Chinese University of Hong Kong and a jointly awarded Ph.D. in psychology and cognitive neuroscience from the University of Melbourne and the University of Cologne. His research focuses on metacognition, decision confidence, and the cognitive and neural basis of decision making. He is also a Registered Social Worker (RSW) in Hong Kong.",
        "He develops interactive teaching materials for statistics and research methods, including the Project Viz library from which this book is drawn.",
    ];
    if (about.paragraphs !== aboutParagraphs.length) {
        throw new Error(`About the author has ${about.paragraphs} paragraphs`);
    }
    if (about.paragraph !== aboutParagraphs[0]) {
        throw new Error("About the author first paragraph is not the author’s wording");
    }
    if (about.second !== aboutParagraphs[1]) {
        throw new Error("About the author second paragraph is not the author’s wording");
    }
    if (parseFloat(about.indent) !== 0) {
        throw new Error(`About the author first paragraph is indented (${about.indent})`);
    }
    if (!(parseFloat(about.secondIndent) > 8)) {
        throw new Error(`About the author second paragraph has no first-line indent (${about.secondIndent})`);
    }
}

function deroman(value) {
    const digits = { m: 1000, d: 500, c: 100, l: 50, x: 10, v: 5, i: 1 };
    let total = 0;
    for (let index = 0; index < value.length; index++) {
        const current = digits[value[index]];
        const next = digits[value[index + 1]] || 0;
        if (!current) throw new Error(`Folio is not roman (${value})`);
        total += current < next ? -current : current;
    }
    return total;
}

function assertPdfIntroduction(blocks) {
    const intro = blocks.find((block) => block.kind === "h1" && block.navKind === "intro");
    const para = intro ? blocks[blocks.indexOf(intro) + 1] : null;
    if (!para || para.kind !== "p") throw new Error("Introduction has no opening paragraph");
    const text = para.html.replace(/<[^>]+>/g, "");
    const bookOnly = "Score 8 or more out of 10 on the end-of-section self-tests to get a collectible bookmark.";
    const pdfLine = "In the online Book view, a score of 8 or more out of 10 on the end-of-section self-tests earns a collectible bookmark.";
    const lookLine = "Each demonstration follows the same structure: Why, How, Key points, and Look. Look describes the figure on the page, and the figure number opens the live demonstration.";
    if (text.includes(bookOnly)) throw new Error("PDF introduction still tells the reader to score a self-test");
    if (!text.includes(pdfLine)) throw new Error("PDF introduction does not name the Book view self-test");
    if (!text.includes(lookLine)) throw new Error("PDF introduction does not use the Look convention");
    if (text.includes("Try this")) throw new Error("PDF introduction still names Try this");
    if (/book-only|pdf-only/.test(para.html)) throw new Error("A medium span leaked into the PDF introduction");
    if (blocks.some((block) => /book-cover-thumb|cover-6x9/.test(block.html || ""))) {
        throw new Error("The website cover thumbnail leaked into the PDF");
    }
}

async function main() {
    assertBackMatter(ROOT);
    const extras = JSON.parse(await readFile(path.join(HERE, "extra-figures.json"), "utf8"));
    const { blocks, figures, nav } = loadBook(extras);
    if (!figures.length) throw new Error("No figures were found in the book chapters");
    assertPdfIntroduction(blocks);
    const list = listBlocks(figures, nav);
    prepareBlocks(blocks);
    await mkdir(BUILD, { recursive: true });
    const measurePath = path.join(BUILD, "measure.html");
    await writeFile(measurePath, measureDocument(blocks, list));
    const http = await serve(ROOT);
    try {
        await withChrome(async (cdp) => {
            await cdp.navigate(`${http.origin}/book/pdf/build/measure.html`);
            await typesetMath(cdp);
            const measured = await cdp.evaluate(`(() => {
                const column = document.getElementById("col");
                const em = parseFloat(getComputedStyle(column).fontSize) || 0;
                const pageH = document.getElementById("sentinel").getBoundingClientRect().height;
                const blocks = [...document.querySelectorAll("#col .block")].map((el) => el.getBoundingClientRect().height);
                const listHeading = document.getElementById("list-h");
                const listStyle = getComputedStyle(listHeading);
                const listH = listHeading.getBoundingClientRect().height + parseFloat(listStyle.marginTop) + parseFloat(listStyle.marginBottom);
                const rows = [...document.querySelectorAll("#list-stack ul")].map((el) => el.getBoundingClientRect().height);
                const pending = [...document.images].filter((img) => !img.complete).length;
                return { em, pageH, blocks, listH, rows, pending };
            })()`);
            if (measured.pending) throw new Error(`${measured.pending} images did not load`);
            if (!measured.pageH) throw new Error("Could not measure the page height");
            if (!measured.em) throw new Error("Could not measure the body em");
            blocks.forEach((block, index) => {
                block.h = measured.blocks[index];
            });
            list.forEach((block, index) => {
                block.h = index === 0 ? measured.listH : measured.rows[index - 1];
            });
            const gap = (prev, next) => spaceBefore(prev, next, measured.em);
            const bodyPages = rescueWidows(pack(blocks, measured.pageH, gap), measured.pageH, gap);
            const pageOf = new Map();
            bodyPages.forEach((page, index) => {
                for (const block of page) {
                    if (block.figureId) pageOf.set(block.figureId, index + 1);
                }
            });
            for (const figure of figures) {
                figure.page = pageOf.get(figure.id);
                if (!figure.page) throw new Error(`Figure ${figure.caption} was not placed`);
            }
            const listPages = pack(list, measured.pageH, 0);
            const filled = fillListPages(listPages, figures);
            const cover = extractArticles(readFileSync(path.join(HERE, "sources", "cover.html"), "utf8"));
            const front = extractArticles(readFileSync(path.join(HERE, "sources", "front-matter.html"), "utf8"));
            if (cover.length !== 1) throw new Error("Cover source should be one page");
            const prefaceAt = front.findIndex((article) => article.includes('aria-label="Preface"'));
            if (prefaceAt < 0) throw new Error("Preface page not found in front matter");
            const acknowledgementsAt = front.findIndex((article) => article.includes('aria-label="Acknowledgements"'));
            if (acknowledgementsAt < 0) throw new Error("Acknowledgements page not found in front matter");
            if (acknowledgementsAt !== prefaceAt + 1) throw new Error("Acknowledgements does not follow the Preface");
            const aboutAt = front.findIndex((article) => article.includes('aria-label="About the author"'));
            if (aboutAt < 0) throw new Error("About the author page not found in front matter");
            if (aboutAt !== acknowledgementsAt + 1) throw new Error("About the author does not follow the Acknowledgements");
            /* Outline pages are 0-based and come from the printed
               destination ids. Contents, the demonstration list, and
               the figure list can each run to more than one page, so
               a front-matter bookmark cannot keep a fixed index. */
            const prefaceIndex = 1 + prefaceAt + filled.length;
            const prefaceRoman = roman(prefaceIndex);
            const acknowledgementsRoman = roman(prefaceIndex + 1);
            const aboutAuthorRoman = roman(prefaceIndex + 2);
            const html = finalDocument(cover[0], front, filled, bodyPages, prefaceRoman, acknowledgementsRoman, aboutAuthorRoman, nav, measured.em);
            const destPage = pagesOfDests(html);
            const outline = [
                outlineEntry("Title page", "dest-title", destPage),
                outlineEntry("Copyright", "dest-copyright", destPage),
                outlineEntry("Use of generative AI", "dest-ai", destPage),
                outlineEntry("Contents", "dest-contents", destPage),
                outlineEntry("List of demonstrations", "dest-demos", destPage),
                outlineEntry("List of figures", "dest-figures", destPage),
                outlineEntry("Preface", "dest-preface", destPage),
                outlineEntry("Acknowledgements", "dest-acknowledgements", destPage),
                outlineEntry("About the author", "dest-about-author", destPage),
                ...outlineTree(nav, destPage),
            ];
            await writeFile(path.join(BUILD, "outline.json"), JSON.stringify(outline));
            const bookPath = path.join(BUILD, "book.html");
            await writeFile(bookPath, html);
            await cdp.navigate(`${http.origin}/book/pdf/build/book.html`);
            await typesetMath(cdp);
            const layout = await cdp.evaluate(`(() => {
                function px(value) { return parseFloat(value) || 0; }
                function margins(page) {
                    const inner = page.querySelector(".body-inner");
                    if (inner) {
                        const style = getComputedStyle(inner);
                        return { left: px(style.left), right: px(style.right) };
                    }
                    const style = getComputedStyle(page);
                    return { left: px(style.paddingLeft), right: px(style.paddingRight) };
                }
                function wordBreaks(el) {
                    const nodes = [];
                    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
                    let node;
                    while ((node = walker.nextNode())) nodes.push(node);
                    let count = 0;
                    let lastTop = null;
                    let lastCh = "";
                    for (const textNode of nodes) {
                        const text = textNode.textContent;
                        for (let i = 0; i < text.length; i++) {
                            const ch = text[i];
                            if (ch === "\\u00ad") continue;
                            const range = document.createRange();
                            range.setStart(textNode, i);
                            range.setEnd(textNode, i + 1);
                            const box = range.getClientRects()[0];
                            if (!box) continue;
                            if (lastTop != null && box.top - lastTop > 2 && /[A-Za-z]/.test(lastCh) && /[a-z]/.test(ch)) count += 1;
                            lastTop = box.top;
                            lastCh = ch;
                        }
                    }
                    return count;
                }
                function backKind(page) {
                    const glossary = page.querySelector("#dest-glossary, .gloss-item");
                    const notation = page.querySelector("#dest-notation, .symbol-item, .formula-note");
                    const answers = page.querySelector("#dest-answers, h3.book-check-title, p.answer-item");
                    const kinds = [glossary && "glossary", notation && "notation", answers && "answers"].filter(Boolean);
                    if (kinds.length > 1) return "mixed";
                    return kinds[0] || "";
                }
                const pages = [...document.querySelectorAll("article.page")].map((page, index) => {
                    const box = page.getBoundingClientRect();
                    const inner = page.querySelector(".body-inner");
                    const head = page.querySelector(".running-head-text");
                    const side = page.querySelector(".running-head");
                    return {
                        index,
                        w: box.width,
                        h: box.height,
                        overflow: Math.max(page.scrollHeight - page.clientHeight, inner ? inner.scrollHeight - inner.clientHeight : 0),
                        head: head ? head.textContent : "",
                        headOverflow: head ? head.scrollWidth - head.clientWidth : 0,
                        side: side ? side.className : "",
                        margins: margins(page),
                        back: backKind(page),
                    };
                });
                function refLineLefts(el, measure) {
                    const lines = [];
                    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
                    let node;
                    while ((node = walker.nextNode())) {
                        const text = node.textContent;
                        for (let i = 0; i < text.length; i++) {
                            if (text[i].trim() === "") continue;
                            const range = document.createRange();
                            range.setStart(node, i);
                            range.setEnd(node, i + 1);
                            const box = range.getClientRects()[0];
                            if (!box || box.width < 0.2) continue;
                            const found = lines.find((item) => Math.abs(item.top - box.top) < 1.5);
                            if (!found) lines.push({ top: box.top, left: box.left - measure });
                            else if (box.left - measure < found.left) found.left = box.left - measure;
                        }
                    }
                    lines.sort((a, b) => a.top - b.top);
                    return lines.map((line) => Math.round(line.left * 10) / 10);
                }
                const refs = [...document.querySelectorAll(".body-page p.ref-item")].map((el) => {
                    const style = getComputedStyle(el);
                    const measure = el.parentElement.getBoundingClientRect().left;
                    return {
                        text: el.textContent.slice(0, 48),
                        indent: style.textIndent,
                        align: style.textAlign,
                        hyphens: style.hyphens,
                        lines: refLineLefts(el, measure),
                    };
                });
                const prose = [...document.querySelectorAll(".body-page p")].filter((para) => !para.classList.contains("book-label") && !para.classList.contains("book-subhead") && !para.classList.contains("ref-item") && !para.closest(".book-bridge"));
                const flush = prose.find((para) => para.classList.contains("flush"));
                const indented = prose.find((para) => !para.classList.contains("flush"));
                let hyphenBreaks = 0;
                let sampled = 0;
                for (const para of prose) {
                    if (para.textContent.length < 280) continue;
                    hyphenBreaks += wordBreaks(para);
                    sampled += 1;
                    if (sampled >= 14) break;
                }
                const coverTitle = document.querySelector(".cover .title-block");
                const author = document.querySelector(".title-page .author");
                const bodyPara = prose[0];
                return {
                    pages,
                    images: document.images.length,
                    pending: [...document.images].filter((img) => !img.complete).length,
                    hyphenBreaks,
                    sampled,
                    flushIndent: flush ? getComputedStyle(flush).textIndent : "",
                    indentedIndent: indented ? getComputedStyle(indented).textIndent : "",
                    refs,
                    authorFont: author ? getComputedStyle(author).fontFamily : "",
                    bodyFont: bodyPara ? getComputedStyle(bodyPara).fontFamily : "",
                    coverLeft: coverTitle ? px(getComputedStyle(coverTitle).left) : 0,
                    lang: document.documentElement.lang,
                    glossary: !!document.getElementById("dest-glossary"),
                    notation: !!document.getElementById("dest-notation"),
                    answers: !!document.getElementById("dest-answers"),
                    answerItems: document.querySelectorAll("p.answer-item").length,
                    answerChecks: document.querySelectorAll("h3.book-check-title").length,
                    answerIds: [...document.querySelectorAll("h3.book-check-title")].map((el) => el.id),
                    chapterChecks: document.querySelectorAll("p.book-check-title").length,
                    pointers: [...document.querySelectorAll("p.book-check-pointer a")].map((el) => el.getAttribute("href")),
                    backChapters: document.querySelectorAll("h2.back-chapter").length,
                    glossTerms: document.querySelectorAll(".gloss-term").length,
                    symbolItems: document.querySelectorAll(".symbol-item").length,
                    formulaNotes: document.querySelectorAll(".formula-note").length,
                    captionLinks: [...document.querySelectorAll("figure.book-fig figcaption a")].map((link) => {
                        const style = getComputedStyle(link);
                        const fontSize = parseFloat(style.fontSize);
                        const canvas = document.createElement("canvas");
                        const ctx = canvas.getContext("2d");
                        ctx.font = style.font;
                        const descent = ctx.measureText(link.textContent).actualBoundingBoxDescent;
                        const offset = parseFloat(style.textUnderlineOffset);
                        const thickness = parseFloat(style.textDecorationThickness);
                        const fontUnderline = (125 / 1024) * fontSize;
                        const rest = link.nextSibling && link.nextSibling.nodeType === Node.TEXT_NODE ? link.nextSibling.textContent : "";
                        return {
                            href: link.getAttribute("href"),
                            text: link.textContent,
                            periodOutside: rest.startsWith("."),
                            color: style.color,
                            style: style.fontStyle,
                            weight: style.fontWeight,
                            decoration: style.textDecorationLine,
                            decorationColor: style.textDecorationColor,
                            thickness,
                            offset,
                            offsetEm: offset / fontSize,
                            descent,
                            gap: fontUnderline + offset - thickness / 2 - descent,
                            skip: style.textDecorationSkipInk,
                        };
                    }),
                    unmarkedLinks: (() => {
                        const groups = {
                            contents: ".toc a",
                            demonstrations: ".demo-list a",
                            figures: ".figure-row a",
                            copyright: ".copyright a",
                            references: ".ref-item a",
                        };
                        const counts = {};
                        const faults = [];
                        for (const name of Object.keys(groups)) {
                            const links = [...document.querySelectorAll(groups[name])];
                            counts[name] = links.length;
                            for (const link of links) {
                                const style = getComputedStyle(link);
                                if (style.textDecorationLine !== "none" || style.color !== "rgb(0, 0, 0)") {
                                    faults.push({
                                        name,
                                        text: link.textContent.replace(/\\s+/g, " ").trim().slice(0, 80),
                                        deco: style.textDecorationLine,
                                        color: style.color,
                                    });
                                    break;
                                }
                            }
                        }
                        return { counts, faults };
                    })(),
                    letteredCaptionLinks: [...document.querySelectorAll("figure.book-fig")].filter((fig) => /[a-z]$/.test(fig.id) && fig.querySelector("figcaption a")).length,
                    proseFigureLinks: [...document.querySelectorAll(".body-inner p a, .body-inner .ol-item a, .body-inner .ul-item a")].filter((link) => /^Figure\\b/.test(link.textContent)).length,
                    keyTerms: [...document.querySelectorAll("em.key-term")].map((term) => ({
                        style: getComputedStyle(term).fontStyle,
                        weight: String(getComputedStyle(term).fontWeight),
                        bad: !!term.closest("h1, h2, h3, figcaption, .book-goals, .book-label, .book-subhead, .connection-formula-line, .formula-text"),
                    })),
                    citationHits: ((document.querySelector(".copyright") || {}).textContent || "").match(/Version 0\\.1\\.17/g)?.length || 0,
                    preface: (() => {
                        const page = document.querySelector('article[aria-label="Preface"]');
                        if (!page) return null;
                        const link = document.querySelector('.toc a[href="#dest-preface"]');
                        return {
                            head: !!page.querySelector(".running-head"),
                            folio: page.querySelector(".folio") ? page.querySelector(".folio").textContent.trim() : "",
                            text: (page.textContent || "").replace(/\\u00ad/g, ""),
                            toc: link ? link.textContent : "",
                            opening: page.classList.contains("opening"),
                        };
                    })(),
                    acknowledgements: (() => {
                        const page = document.querySelector('article[aria-label="Acknowledgements"]');
                        if (!page) return null;
                        const para = page.querySelector("h1 + p");
                        const heading = page.querySelector("h1");
                        return {
                            head: !!page.querySelector(".running-head"),
                            folio: page.querySelector(".folio") ? page.querySelector(".folio").textContent.trim() : "",
                            heading: heading ? heading.textContent.trim() : "",
                            paragraph: para ? (para.textContent || "").replace(/\\u00ad/g, "") : "",
                            paragraphs: page.querySelectorAll("p").length,
                            indent: para ? getComputedStyle(para).textIndent : "",
                            opening: page.classList.contains("opening"),
                            fronts: [...document.querySelectorAll(".toc .front a")].map((link) => link.textContent),
                        };
                    })(),
                    aboutAuthor: (() => {
                        const page = document.querySelector('article[aria-label="About the author"]');
                        if (!page) return null;
                        const paras = [...page.querySelectorAll("p")];
                        const heading = page.querySelector("h1");
                        const plain = (el) => (el ? (el.textContent || "").replace(/\\u00ad/g, "") : "");
                        return {
                            head: !!page.querySelector(".running-head"),
                            folio: page.querySelector(".folio") ? page.querySelector(".folio").textContent.trim() : "",
                            heading: heading ? heading.textContent.trim() : "",
                            paragraph: plain(paras[0]),
                            second: plain(paras[1]),
                            paragraphs: paras.length,
                            indent: paras[0] ? getComputedStyle(paras[0]).textIndent : "",
                            secondIndent: paras[1] ? getComputedStyle(paras[1]).textIndent : "",
                            opening: page.classList.contains("opening"),
                        };
                    })(),
                    wideNotation: [...document.querySelectorAll(".formula-text, .symbol")].filter((el) => el.scrollWidth > el.clientWidth + 2).map((el) => el.textContent).slice(0, 4),
                };
            })()`);
            const overflow = layout.pages.filter((page) => page.overflow > 2);
            if (overflow.length) {
                console.warn("Pages with content past the trim:", overflow.map((page) => `${page.index + 1}:${Math.round(page.overflow)}`).join(", "));
            }
            const clipped = overflow.filter((page) => page.overflow > 6);
            if (clipped.length) {
                throw new Error(`Content is clipped: ${clipped.map((page) => `${page.index + 1}:${Math.round(page.overflow)}`).join(", ")}`);
            }
            const tightHeads = layout.pages.filter((page) => page.headOverflow > 1);
            if (tightHeads.length) {
                throw new Error(`Running head does not fit on one line: ${tightHeads.map((page) => page.head).join(" | ")}`);
            }
            if (layout.pending) throw new Error(`${layout.pending} images missing from the print document`);
            if (layout.lang !== "en-GB") throw new Error(`Print document lang is ${layout.lang}`);
            if (!layout.bodyFont.startsWith('"Crimson Text"') && !layout.bodyFont.startsWith("Crimson Text")) {
                throw new Error(`Body face is ${layout.bodyFont}`);
            }
            if (!layout.authorFont.includes("Liberation Sans")) throw new Error(`Title-page author face is ${layout.authorFont}`);
            if (parseFloat(layout.flushIndent) !== 0) throw new Error(`First paragraph after a heading is indented (${layout.flushIndent})`);
            if (!(parseFloat(layout.indentedIndent) > 8)) throw new Error(`Body paragraph has no first-line indent (${layout.indentedIndent})`);
            if (!layout.refs.length) throw new Error("No chapter reference entries were printed");
            for (const ref of layout.refs) {
                if (!String(ref.indent).startsWith("-")) throw new Error(`Reference indent is not hanging (${ref.indent}): ${ref.text}`);
                if (ref.align !== "left") throw new Error(`Reference is ${ref.align}, not left-aligned: ${ref.text}`);
                if (ref.hyphens !== "manual") throw new Error(`Reference hyphenation is ${ref.hyphens}: ${ref.text}`);
                if (!ref.lines.length) throw new Error(`Reference has no measured lines: ${ref.text}`);
                if (Math.abs(ref.lines[0]) > 2) throw new Error(`Reference first line is off the measure (${ref.lines.join(", ")}): ${ref.text}`);
                const wraps = ref.lines.slice(1);
                if (!wraps.length) continue;
                const hang = wraps[0];
                if (hang < 8) throw new Error(`Reference wrap is not indented (${ref.lines.join(", ")}): ${ref.text}`);
                for (const left of wraps) {
                    if (left < 8) throw new Error(`Reference fragment sits on the measure (${ref.lines.join(", ")}): ${ref.text}`);
                    if (Math.abs(left - hang) > 2) throw new Error(`Reference wraps are not even (${ref.lines.join(", ")}): ${ref.text}`);
                }
            }
            if (layout.hyphenBreaks < 1) throw new Error("Hyphenation did not break any sampled word");
            const offSize = layout.pages.filter((page) => Math.abs(page.w - 576) > 1 || Math.abs(page.h - 864) > 1);
            if (offSize.length) throw new Error(`Page box is not 6×9 CSS inches: ${offSize[0].w}×${offSize[0].h}`);
            const odd = layout.pages[4];
            const even = layout.pages[5];
            if (!(odd.margins.left > odd.margins.right + 8)) throw new Error(`Recto margins are not mirrored (${odd.margins.left}/${odd.margins.right})`);
            if (!(even.margins.left + 8 < even.margins.right)) throw new Error(`Verso margins are not mirrored (${even.margins.left}/${even.margins.right})`);
            if (Math.abs(layout.coverLeft - 86.4) > 2) throw new Error(`Cover type inset moved (${layout.coverLeft})`);
            const badHeads = layout.pages.filter((page) => page.side && ((page.index % 2 === 1) !== page.side.includes("verso")));
            if (badHeads.length) throw new Error(`Running head is on the wrong side of page ${badHeads[0].index + 1}`);
            assertBackMatterPrint(layout, blocks, figures);
            console.log(`Hyphenation breaks in sample: ${layout.hyphenBreaks}`);
            console.log(`Indents: flush ${layout.flushIndent}, paragraph ${layout.indentedIndent}`);
            const wrappedRefs = layout.refs.filter((ref) => ref.lines.length > 1);
            const hang = wrappedRefs.length ? wrappedRefs[0].lines[1] : 0;
            console.log(`References: ${layout.refs.length} (${wrappedRefs.length} wrapped, hang ${hang}px)`);
            const pdf = await cdp.printPdf();
            await writeFile(PDF_PATH, pdf);
            const shot = await cdp.screenshot({ x: 0, y: 0, width: 576, height: 864, scale: 200 / 96 });
            await writeFile(path.join(BUILD, "cover-render.png"), shot);
            console.log(`Pages in HTML: ${layout.pages.length}`);
            console.log(`Body pages: ${bodyPages.length}`);
            console.log(`List of figures pages: ${filled.length} (preface folio ${prefaceRoman}, acknowledgements folio ${acknowledgementsRoman}, about the author folio ${aboutAuthorRoman})`);
            console.log(`Figures: ${figures.length}`);
            console.log(`Wrote ${path.relative(ROOT, PDF_PATH)}`);
        });
    } finally {
        await http.close();
    }
    await writeFile(
        path.join(BUILD, "caption-links.json"),
        JSON.stringify(figures.filter((figure) => figure.href).map((figure) => figure.href)),
    );
    await checkPdf(PDF_PATH);
}

function checkPdf(file) {
    return new Promise((resolve, reject) => {
        const child = spawn("python3", [
            path.join(HERE, "finish_pdf.py"),
            file,
            path.join(BUILD, "outline.json"),
            path.join(BUILD, "caption-links.json"),
        ], { stdio: ["ignore", "pipe", "pipe"] });
        let out = "";
        let err = "";
        child.stdout.on("data", (chunk) => { out += chunk; });
        child.stderr.on("data", (chunk) => { err += chunk; });
        child.on("close", (code) => {
            if (code !== 0) {
                reject(new Error(err || out));
                return;
            }
            console.log(out.trim());
            const lines = out.trim().split("\n");
            const boxes = lines[1] || "";
            if (!boxes.includes("(432.0, 648.0)") || boxes.includes("),")) {
                reject(new Error(`Unexpected page size: ${boxes}`));
                return;
            }
            resolve();
        });
    });
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
