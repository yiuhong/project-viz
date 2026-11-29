/*
 * Rebuild the 6×9 draft PDF from the live Book view, the locked cover,
 * and the approved front matter.
 *
 *   node book/pdf/build.mjs
 *
 * Writes book/visual-demonstrations.pdf.
 * Extra figures are book/pdf/figures/, named in book/pdf/extra-figures.json.
 * Refresh those with: node book/pdf/capture_extras.mjs
 */
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { serve, withChrome } from "./chrome.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const BUILD = path.join(HERE, "build");
const PDF_PATH = path.join(ROOT, "book", "visual-demonstrations.pdf");

const CHAPTERS = [
    "book/index.html",
    "book/chapter-1.html",
    "book/chapter-2.html",
    "book/chapter-3.html",
    "book/chapter-4.html",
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
    return html.slice(node.openEnd, node.closeStart);
}

function findChild(node, tag, className) {
    return (node.children || []).find((child) => child.tag === tag && (!className || classes(child).has(className)));
}

function findImg(node) {
    if (!node || node.text) return null;
    if (node.tag === "img") return node;
    for (const child of node.children || []) {
        const found = findImg(child);
        if (found) return found;
    }
    return null;
}

function esc(value) {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}

function captionFor(number, title, subhead, letter, label) {
    if (letter) {
        const text = label.endsWith(".") ? label : `${label}.`;
        return `Figure ${number}${letter}. ${text}`;
    }
    const sub = subhead ? (subhead.endsWith(".") ? subhead : `${subhead}.`) : "";
    return sub ? `Figure ${number}. ${title}. ${sub}` : `Figure ${number}. ${title}.`;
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

function walkChildren(nodes, ctx, blocks, figures, extras) {
    for (const node of nodes || []) {
        if (node.text) continue;
        const cls = classes(node);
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
                /* Chapters 1–3 put the h1 in the header, before any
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
        if (node.tag === "p" && cls.has("book-subhead")) {
            push(blocks, { kind: "subhead", html: `<p class="book-subhead">${sliceInner(ctx.html, node)}</p>`, keep: true });
            continue;
        }
        if (node.tag === "p" && cls.has("book-label")) {
            push(blocks, { kind: "label", html: `<p class="book-label">${sliceInner(ctx.html, node)}</p>`, keep: true });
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

function emitFigure(node, ctx, blocks, figures, extras) {
    const img = findImg(node);
    if (!img || !ctx.demo) return;
    const src = img.attrs.src || "";
    const mainCaption = captionFor(ctx.demo.number, ctx.demo.title, ctx.demo.subhead);
    pushFigure(blocks, figures, {
        src: src.startsWith("/") ? src : `/book/${src.replace(/^\.\//, "")}`,
        width: img.attrs.width || "",
        height: img.attrs.height || "",
        caption: mainCaption,
        number: ctx.demo.number,
        letter: "",
        chapterTitle: ctx.demo.chapterTitle,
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
        html: `<figure class="book-fig" id="${id}"><img src="${esc(figure.src)}"${dims} alt="${esc(figure.caption)}"><figcaption>${esc(figure.caption)}</figcaption></figure>`,
    });
    figures.push({ ...figure, id, blockIndex: blocks.length - 1 });
}

function push(blocks, block) {
    blocks.push({ keep: false, breakBefore: false, ...block });
}

function pack(blocks, pageH, gap) {
    const pages = [];
    let current = [];
    let used = 0;
    function flush() {
        if (current.length) pages.push(current);
        current = [];
        used = 0;
    }
    function glueCount(index) {
        let count = 1;
        let height = blocks[index].h;
        while (
            count < 4 &&
            index + count < blocks.length &&
            blocks[index + count - 1].keep &&
            height < pageH * 0.82
        ) {
            height += gap + blocks[index + count].h;
            count += 1;
        }
        return count;
    }
    for (let index = 0; index < blocks.length; index++) {
        const block = blocks[index];
        if (block.h <= 0) continue;
        if (block.breakBefore && current.length) flush();
        const glue = glueCount(index);
        let glueHeight = 0;
        for (let step = 0; step < glue; step++) {
            glueHeight += blocks[index + step].h;
            if (step) glueHeight += gap;
        }
        const leading = current.length ? gap : 0;
        if (current.length && used + leading + glueHeight > pageH + 0.75) flush();
        if (block.h > pageH + 1) {
            console.warn(`Block taller than a page (${block.kind}, ${block.h.toFixed(1)}px)`);
        }
        const gapNow = current.length ? gap : 0;
        current.push(block);
        used += gapNow + block.h;
    }
    flush();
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
<html lang="en">
<head>
    <meta charset="utf-8">
    <title>Visual Demonstrations of Statistical Concepts</title>
    <link rel="stylesheet" href="/book/pdf/sources/shared.css">
    <link rel="stylesheet" href="/book/pdf/sources/cover.css">
    <link rel="stylesheet" href="/book/pdf/sources/book-print.css">
    ${styles || ""}
</head>
<body>
`;
}

function measureDocument(blocks, list) {
    const body = blocks.map((block, index) => `<div class="block" id="b${index}">${block.html}</div>`).join("");
    const rows = list.map((block, index) => {
        if (block.kind === "h1") return `<div class="figures" id="list-h-wrap">${block.html.replace('<h1 id="dest-figures">', '<h1 id="list-h">')}</div>`;
        return `<div class="figures"><ul class="figure-list" id="l${index}">${block.html}</ul></div>`;
    }).join("");
    return `${shell(`<style>
        #list-stack { position: absolute; top: 0; left: 6in; }
        #list-stack .figures { width: 4.25in; }
        #col.body-inner {
            position: static;
            overflow: visible;
            width: 4.25in;
            height: auto;
            top: auto;
            right: auto;
            bottom: auto;
            left: auto;
        }
    </style>`)}
<div class="body-page"><div class="body-inner" id="col">${body}</div></div>
<div id="list-stack">${rows}</div>
<div id="sentinel" style="position:absolute;left:-20in;top:0;height:7in;width:4.25in"></div>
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

function linkifyUrls(html) {
    return html.replace(/https:\/\/(?:<wbr>|[^\s<"'])+/g, (match, offset, source) => {
        const previous = source[offset - 1];
        if (previous === '"' || previous === "'") return match;
        const trimmed = match.replace(/[).,;]+$/g, "");
        const suffix = match.slice(trimmed.length);
        const href = trimmed.replace(/<wbr>/g, "");
        return `<a class="quiet-link" href="${esc(href)}">${trimmed}</a>${suffix}`;
    });
}

function wireFrontMatter(front, nav) {
    const chapters = nav.filter((item) => item.kind === "chapter").map((item) => item.dest);
    const sections = nav.filter((item) => item.kind === "section").map((item) => item.dest);
    const demos = nav.filter((item) => item.kind === "demo").map((item) => item.dest);
    const refs = nav.filter((item) => item.kind === "references").map((item) => item.dest);
    const intro = nav.find((item) => item.kind === "intro");
    if (!intro) throw new Error("Introduction heading was not found");
    const joined = front.join("\n");
    assertSameLabels("contents chapters", labels(joined, "chapter"), nav.filter((item) => item.kind === "chapter").map((item) => item.title));
    assertSameLabels("contents sections", labels(joined, "section"), nav.filter((item) => item.kind === "section").map((item) => item.title));
    assertSameLabels("demonstration titles", labels(joined, "demo"), nav.filter((item) => item.kind === "demo").map((item) => item.title));
    const used = {
        front: { i: 0 },
        chapter: { i: 0 },
        section: { i: 0 },
        refs: { i: 0 },
        demoChapter: { i: 0 },
        demoSection: { i: 0 },
        demo: { i: 0 },
    };
    const linked = front.map((article) => {
        let html = article;
        html = html.replace("<h1>Use of generative AI</h1>", '<h1 id="dest-ai">Use of generative AI</h1>');
        html = html.replace("<h1>Contents</h1>", '<h1 id="dest-contents">Contents</h1>');
        html = html.replace("<h1>List of demonstrations</h1>", '<h1 id="dest-demos">List of demonstrations</h1>');
        html = html.replace("<h1>Preface</h1>", '<h1 id="dest-preface">Preface</h1>');
        html = html.replace('aria-label="Copyright and citation">', 'aria-label="Copyright and citation"><span id="dest-copyright"></span>');
        html = html.replace('aria-label="Title page">', 'aria-label="Title page"><span id="dest-title"></span>');
        if (html.includes('class="toc"')) {
            html = linkListItems(html, "front", ["dest-ai", intro.dest], used.front);
            html = linkListItems(html, "chapter", chapters, used.chapter);
            html = linkListItems(html, "section", sections, used.section);
            html = linkListItems(html, "refs", refs, used.refs);
        }
        if (html.includes('class="demo-list"')) {
            html = linkListItems(html, "chapter-name", chapters, used.demoChapter);
            html = linkListItems(html, "section-name", sections, used.demoSection);
            html = linkListItems(html, "demo", demos, used.demo);
        }
        return html;
    });
    const expect = [
        ["contents front matter", used.front.i, 2],
        ["contents chapters", used.chapter.i, chapters.length],
        ["contents sections", used.section.i, sections.length],
        ["contents references", used.refs.i, refs.length],
        ["demonstration chapters", used.demoChapter.i, chapters.length],
        ["demonstration sections", used.demoSection.i, sections.length],
        ["demonstrations", used.demo.i, demos.length],
    ];
    for (const [label, got, want] of expect) {
        if (got !== want) throw new Error(`${label}: linked ${got}, expected ${want}`);
    }
    return linked;
}

function finalDocument(coverHtml, frontHtml, listPages, bodyPages, prefaceRoman, nav) {
    const front = wireFrontMatter(frontHtml, nav).map((article) => {
        if (article.includes('aria-label="Preface draft"')) {
            return article.replace('<div class="folio">ix</div>', `<div class="folio">${prefaceRoman}</div>`);
        }
        return article;
    });
    const prefaceAt = front.findIndex((article) => article.includes('aria-label="Preface draft"'));
    const figureHtml = listPages.map((page, index) => {
        const folio = roman(9 + index);
        return `<article class="page interior figures" aria-label="${esc(page.label)}">
${page.heading}
<ul class="figure-list">
${page.rows}
</ul>
<div class="folio">${folio}</div>
</article>`;
    }).join("\n");
    if (prefaceAt < 0) throw new Error("Preface page not found in front matter");
    front.splice(prefaceAt, 0, figureHtml);
    const body = bodyPages.map((page, index) => `<article class="page body-page" aria-label="Page ${index + 1}">
<div class="body-inner">
${page.map((block) => block.html).join("\n")}
</div>
<div class="folio">${index + 1}</div>
</article>`).join("\n");
    return linkifyUrls(`${shell()}
${coverHtml}
${front.join("\n")}
${body}
</body></html>`);
}

function outlineTree(nav, destPage) {
    const items = [];
    let chapter = null;
    for (const entry of nav) {
        if (entry.kind === "demo") continue;
        const page = destPage.get(entry.dest);
        if (page == null) throw new Error(`No page for outline destination ${entry.dest}`);
        const item = { title: entry.title, page, children: [] };
        if (entry.kind === "intro" || entry.kind === "chapter") {
            chapter = item;
            items.push(item);
        } else if (chapter) {
            chapter.children.push({ title: entry.title, page });
        } else {
            items.push(item);
        }
    }
    return items;
}

async function main() {
    const extras = JSON.parse(await readFile(path.join(HERE, "extra-figures.json"), "utf8"));
    const { blocks, figures, nav } = loadBook(extras);
    if (!figures.length) throw new Error("No figures were found in the book chapters");
    const list = listBlocks(figures, nav);
    await mkdir(BUILD, { recursive: true });
    const measurePath = path.join(BUILD, "measure.html");
    await writeFile(measurePath, measureDocument(blocks, list));
    const http = await serve(ROOT);
    try {
        await withChrome(async (cdp) => {
            await cdp.navigate(`${http.origin}/book/pdf/build/measure.html`);
            const measured = await cdp.evaluate(`(() => {
                const gap = parseFloat(getComputedStyle(document.getElementById("col")).gap) || 0;
                const pageH = document.getElementById("sentinel").getBoundingClientRect().height;
                const blocks = [...document.querySelectorAll("#col .block")].map((el) => el.getBoundingClientRect().height);
                const listHeading = document.getElementById("list-h");
                const listStyle = getComputedStyle(listHeading);
                const listH = listHeading.getBoundingClientRect().height + parseFloat(listStyle.marginTop) + parseFloat(listStyle.marginBottom);
                const rows = [...document.querySelectorAll("#list-stack ul")].map((el) => el.getBoundingClientRect().height);
                const pending = [...document.images].filter((img) => !img.complete).length;
                return { gap, pageH, blocks, listH, rows, pending };
            })()`);
            if (measured.pending) throw new Error(`${measured.pending} images did not load`);
            if (!measured.pageH) throw new Error("Could not measure the page height");
            blocks.forEach((block, index) => {
                block.h = measured.blocks[index];
            });
            list.forEach((block, index) => {
                block.h = index === 0 ? measured.listH : measured.rows[index - 1];
            });
            const bodyPages = pack(blocks, measured.pageH, measured.gap);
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
            const prefaceRoman = roman(9 + filled.length);
            const cover = extractArticles(readFileSync(path.join(HERE, "sources", "cover.html"), "utf8"));
            const front = extractArticles(readFileSync(path.join(HERE, "sources", "front-matter.html"), "utf8"));
            if (cover.length !== 1) throw new Error("Cover source should be one page");
            const prefaceAt = front.findIndex((article) => article.includes('aria-label="Preface draft"'));
            if (prefaceAt < 0) throw new Error("Preface page not found in front matter");
            const bodyStart = 1 + prefaceAt + filled.length + 1;
            const destPage = new Map();
            bodyPages.forEach((page, index) => {
                for (const block of page) {
                    if (block.dest) destPage.set(block.dest, bodyStart + index);
                }
            });
            const outline = [
                { title: "Title page", page: 3, children: [] },
                { title: "Copyright", page: 4, children: [] },
                { title: "Use of generative AI", page: 5, children: [] },
                { title: "Contents", page: 6, children: [] },
                { title: "List of demonstrations", page: 7, children: [] },
                { title: "List of figures", page: 1 + prefaceAt, children: [] },
                { title: "Preface", page: 1 + prefaceAt + filled.length, children: [] },
                ...outlineTree(nav, destPage),
            ];
            await writeFile(path.join(BUILD, "outline.json"), JSON.stringify(outline));
            const html = finalDocument(cover[0], front, filled, bodyPages, prefaceRoman, nav);
            const bookPath = path.join(BUILD, "book.html");
            await writeFile(bookPath, html);
            await cdp.navigate(`${http.origin}/book/pdf/build/book.html`);
            const layout = await cdp.evaluate(`(() => {
                const pages = [...document.querySelectorAll("article.page")].map((page, index) => {
                    const box = page.getBoundingClientRect();
                    return {
                        index,
                        w: box.width,
                        h: box.height,
                        overflow: page.scrollHeight - page.clientHeight,
                    };
                });
                return { pages, images: document.images.length, pending: [...document.images].filter((img) => !img.complete).length };
            })()`);
            const overflow = layout.pages.filter((page) => page.overflow > 2);
            if (overflow.length) {
                console.warn("Pages with content past the trim:", overflow.map((page) => `${page.index + 1}:${Math.round(page.overflow)}`).join(", "));
            }
            if (layout.pending) throw new Error(`${layout.pending} images missing from the print document`);
            const pdf = await cdp.printPdf();
            await writeFile(PDF_PATH, pdf);
            const shot = await cdp.screenshot({ x: 0, y: 0, width: 576, height: 864, scale: 200 / 96 });
            await writeFile(path.join(BUILD, "cover-render.png"), shot);
            console.log(`Pages in HTML: ${layout.pages.length}`);
            console.log(`Body pages: ${bodyPages.length}`);
            console.log(`List of figures pages: ${filled.length} (preface folio ${prefaceRoman})`);
            console.log(`Figures: ${figures.length}`);
            console.log(`Wrote ${path.relative(ROOT, PDF_PATH)}`);
        });
    } finally {
        await http.close();
    }
    await checkPdf(PDF_PATH);
}

function checkPdf(file) {
    return new Promise((resolve, reject) => {
        const child = spawn("python3", [
            path.join(HERE, "finish_pdf.py"),
            file,
            path.join(BUILD, "outline.json"),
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
