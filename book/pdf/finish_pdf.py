"""Add the PDF outline and check that printed links land on the right pages."""

import json
import sys
from collections import Counter

from pypdf import PdfReader, PdfWriter
from pypdf.generic import ArrayObject, NameObject, NumberObject


def page_index(reader, destination):
    target = destination["/Page"].get_object()
    for index, page in enumerate(reader.pages):
        if page == target:
            return index
    raise SystemExit(f"Destination page for {destination.get('/Title')} is not in the file")


def find_named(reader, name):
    for key, value in reader.named_destinations.items():
        if str(key).lstrip("/") == name:
            return value
    return None


def named(reader, name):
    found = find_named(reader, name)
    if found is None:
        raise SystemExit(f"Missing named destination {name}")
    return found


def resolve_outline(reader, items):
    resolved = []
    for item in items:
        dest = item.get("dest")
        if not dest:
            raise SystemExit(f"Outline item {item.get('title')!r} has no destination")
        if "page" not in item:
            raise SystemExit(f"Outline item {item['title']!r} has no page")
        page = item["page"]
        destination = find_named(reader, dest)
        if destination is not None:
            named_page = page_index(reader, destination)
            if named_page != page:
                raise SystemExit(
                    f"Outline item {item['title']!r} names page {page + 1}, "
                    f"but {dest} is on page {named_page + 1}"
                )
            page = named_page
        resolved.append({
            "title": item["title"],
            "dest": dest,
            "page": page,
            "children": resolve_outline(reader, item.get("children") or []),
        })
    return resolved


def add_outline(writer, items, parent=None):
    for item in items:
        ref = writer.add_outline_item(
            title=item["title"],
            page_number=item["page"],
            parent=parent,
        )
        add_outline(writer, item.get("children") or [], ref)


def quiet_links(writer):
    for page in writer.pages:
        annots = page.get("/Annots")
        if not annots:
            continue
        for annot in annots:
            obj = annot.get_object()
            if obj.get("/Subtype") != "/Link":
                continue
            obj[NameObject("/Border")] = ArrayObject([
                NumberObject(0), NumberObject(0), NumberObject(0),
            ])
            if "/C" in obj:
                del obj["/C"]


def link_report(reader):
    uris = []
    gotos = []
    for index, page in enumerate(reader.pages):
        for annot in page.get("/Annots") or []:
            obj = annot.get_object()
            if obj.get("/Subtype") != "/Link":
                continue
            action = obj.get("/A")
            if action is not None and str(action.get("/S")) == "/URI":
                uris.append(str(action.get("/URI")))
                continue
            dest = obj.get("/Dest")
            if dest is None and action is not None:
                dest = action.get("/D")
            if dest is None:
                continue
            name = str(dest).lstrip("/")
            gotos.append((index, name, page_index(reader, named(reader, name))))
    return uris, gotos


def outline_titles(reader):
    titles = []

    def walk(items):
        for item in items:
            if isinstance(item, list):
                walk(item)
            else:
                titles.append(str(item.get("/Title") if hasattr(item, "get") else item.title))
                children = getattr(item, "children", None) or []
                # pypdf outline nodes are Destination objects; children are a following list
                # handled when the parent list contains a nested list. Nothing to do here.

    outline = reader.outline
    index = 0
    while index < len(outline):
        item = outline[index]
        if isinstance(item, list):
            outline_titles_from(item, titles)
        else:
            titles.append(item.title)
        index += 1
    return titles


def outline_titles_from(items, titles):
    index = 0
    while index < len(items):
        item = items[index]
        if isinstance(item, list):
            outline_titles_from(item, titles)
        else:
            titles.append(item.title)
            if index + 1 < len(items) and isinstance(items[index + 1], list):
                outline_titles_from(items[index + 1], titles)
                index += 1
        index += 1


def page_headed(reader, heading):
    for index, page in enumerate(reader.pages):
        lines = [line.strip() for line in (page.extract_text() or "").splitlines()]
        if heading in lines:
            return index
    raise SystemExit(f"No page is headed {heading}")


def normalize_pdf_text(value):
    raw = (value or "").replace("\u00ad", "")
    raw = raw.translate({
        0xFB00: "ff",
        0xFB01: "fi",
        0xFB02: "fl",
        0xFB03: "ffi",
        0xFB04: "ffl",
    })
    return " ".join(raw.split())


def outline_page_matches(title, page):
    text = normalize_pdf_text(page.extract_text() or "")
    lines = [normalize_pdf_text(line) for line in (page.extract_text() or "").splitlines() if line.strip()]
    if title == "Title page":
        return "Draft version" in text and "Yiu Hong Ko" in text and "Project Viz" in text
    if title == "Copyright":
        return any(line.startswith("Copyright") for line in lines)
    heading = normalize_pdf_text(title)
    if heading not in text:
        return False
    if title.startswith("Chapter ") and "Chapter learning goals" not in text:
        return False
    if title in {"Contents", "List of demonstrations", "List of figures", "Preface",
                 "Acknowledgements", "About the author", "Introduction", "Glossary",
                 "Notation and formulas", "Suggested answers", "Use of generative AI"}:
        return heading in lines[:4]
    return True


def walk_outline_items(items, out=None):
    found = [] if out is None else out
    for item in items:
        found.append(item)
        walk_outline_items(item.get("children") or [], found)
    return found


def check_outline(reader, outline):
    items = walk_outline_items(outline)
    titles = [item["title"] for item in items]
    chapter_titles = [title for title in titles if title.startswith("Chapter ")]
    if len(chapter_titles) != len(set(chapter_titles)):
        raise SystemExit(f"Outline repeats a chapter title: {chapter_titles}")
    if len(chapter_titles) != 11:
        raise SystemExit(f"Outline has {len(chapter_titles)} chapter bookmarks, expected 11")
    pdf_titles = []
    outline_titles_from(reader.outline, pdf_titles)
    if pdf_titles != titles:
        raise SystemExit("Printed outline titles do not match the generated outline")
    pdf_pages = []

    def walk_pdf(entries):
        index = 0
        while index < len(entries):
            item = entries[index]
            if isinstance(item, list):
                walk_pdf(item)
            else:
                pdf_pages.append(reader.get_destination_page_number(item))
                if index + 1 < len(entries) and isinstance(entries[index + 1], list):
                    walk_pdf(entries[index + 1])
                    index += 1
            index += 1

    walk_pdf(reader.outline)
    if pdf_pages != [item["page"] for item in items]:
        raise SystemExit("Printed outline destinations do not match the generated outline")
    for item in items:
        page = reader.pages[item["page"]]
        if not outline_page_matches(item["title"], page):
            snippet = normalize_pdf_text(page.extract_text() or "")[:160]
            raise SystemExit(
                f"Outline item {item['title']!r} lands on page {item['page'] + 1}, "
                f"which does not open that heading: {snippet}"
            )
        destination = find_named(reader, item["dest"])
        if destination is not None:
            dest_page = page_index(reader, destination)
            if dest_page != item["page"]:
                raise SystemExit(
                    f"Outline item {item['title']!r} is on page {item['page'] + 1}, "
                    f"but {item['dest']} is on page {dest_page + 1}"
                )


def page_prose(page):
    """Join visual line breaks so a sentence can be matched exactly.

    A hyphen at the end of a line is a break, not part of the wording,
    when the next line continues in lowercase. Ligatures are expanded
    so a word set with an fi or fl glyph still matches the source.
    """
    raw = (page.extract_text() or "").replace("\u00ad", "")
    raw = raw.translate({
        0xFB00: "ff",
        0xFB01: "fi",
        0xFB02: "fl",
        0xFB03: "ffi",
        0xFB04: "ffl",
    })
    joined = []
    for line in raw.splitlines():
        if joined and joined[-1].endswith("-") and line[:1].islower():
            joined[-1] = joined[-1][:-1] + line.strip()
        else:
            joined.append(line.strip())
    return " ".join(" ".join(joined).split())


def main():
    pdf_path, outline_path, links_path = sys.argv[1], sys.argv[2], sys.argv[3]
    outline = json.loads(open(outline_path, encoding="utf-8").read())
    expected_links = json.loads(open(links_path, encoding="utf-8").read())
    reader = PdfReader(pdf_path)
    outline = resolve_outline(reader, outline)
    writer = PdfWriter()
    writer.append(reader)
    if reader.metadata:
        writer.add_metadata({key: value for key, value in reader.metadata.items() if value})
    add_outline(writer, outline)
    quiet_links(writer)
    with open(pdf_path, "wb") as handle:
        writer.write(handle)

    check = PdfReader(pdf_path)
    boxes = sorted({
        (round(float(page.mediabox.width), 2), round(float(page.mediabox.height), 2))
        for page in check.pages
    })
    if boxes != [(432.0, 648.0)]:
        raise SystemExit(f"Unexpected page size: {boxes}")
    uris, gotos = link_report(check)
    titles = []
    outline_titles_from(check.outline, titles)
    check_outline(check, outline)

    def require_uri(url):
        count = sum(1 for item in uris if item.rstrip("/") == url.rstrip("/"))
        if count < 1:
            raise SystemExit(f"Missing link to {url}")
        return count

    site = require_uri("https://yiuhong.github.io/project-viz/")
    cc = require_uri("https://creativecommons.org/licenses/by/4.0/")
    orcid = require_uri("https://orcid.org/0000-0003-4436-0166")
    doi = sum(1 for item in uris if item.startswith("https://doi.org/"))
    if doi < 1:
        raise SystemExit("Missing a DOI link from the chapter references")

    samples = {
        "dest-chapter-1": "Chapter 1",
        "dest-part-statistics": "Statistics",
        "dest-part-psychostatistics": "Psychostatistics",
        "dest-chapter-10": "Psychophysics",
        "dest-chapter-11": "Cognitive models",
        "dest-section-1-1": "Center and spread",
        "dest-demo-1-1-1": "Mean, Median, and Mode",
        "fig-2-3-3": "soup analogy",
        "fig-2-4-1": "Chi-Square Distribution",
        "fig-6-1-2": "One binary predictor",
        "fig-6-2-1": "Social support turns the valve",
        "fig-7-1-3": "rows hidden",
        "fig-10-1-1": "binary decisions",
        "fig-11-1-1": "Signal Detection Theory",
        "dest-introduction": "Introduction",
        "dest-answers": "Suggested answers",
        "check-1": "household income",
    }
    landed = []
    for name, snippet in samples.items():
        index = page_index(check, named(check, name))
        text = check.pages[index].extract_text() or ""
        if snippet not in text:
            raise SystemExit(f"{name} lands on page {index + 1}, which does not contain {snippet!r}")
        landed.append(f"{name} -> page {index + 1}")

    pdf_text = "\n".join(normalize_pdf_text(page.extract_text() or "") for page in check.pages)
    if "Moderation Pitfalls Lab" in pdf_text:
        raise SystemExit("The PDF still prints Moderation Pitfalls Lab")
    if pdf_text.count("When a Moderation Test Misleads") < 3:
        raise SystemExit("The PDF does not print When a Moderation Test Misleads in the list, the chapter heading, and the figure caption")
    if "moderation_pitfalls_lab.html" not in " ".join(uris):
        raise SystemExit("The PDF lost the moderation demonstration URL")

    found_uris = Counter(item.rstrip("/") for item in uris)
    wanted = Counter(item.rstrip("/") for item in expected_links)
    if not wanted:
        raise SystemExit("No caption links were expected")
    for url, count in sorted(wanted.items()):
        if found_uris[url] < count:
            raise SystemExit(f"Caption link {url} appears {found_uris[url]} times, expected at least {count}")
        if "/statistics/" not in url or not url.endswith(".html"):
            raise SystemExit(f"Caption link is not a demonstration page: {url}")

    needed = ["Title page", "Copyright", "Use of generative AI", "Contents",
              "List of demonstrations", "List of figures", "Preface", "Acknowledgements",
              "About the author", "Introduction",
              "Chapter 1 – Describing data", "1.1 Center and spread", "4.1 Association",
              "Part 1 – Statistics", "Part 2 – Psychostatistics",
              "Chapter 10 – Psychophysics",
              "Chapter 11 – Cognitive models",
              "Glossary", "Notation and formulas", "Suggested answers"]
    for title in needed:
        if title not in titles:
            raise SystemExit(f"Outline is missing {title}")
    if titles[-3:] != ["Glossary", "Notation and formulas", "Suggested answers"]:
        raise SystemExit(f"Outline does not end with the back matter ({titles[-3:]})")
    pivot = titles.index("Preface")
    if titles[pivot:pivot + 4] != ["Preface", "Acknowledgements", "About the author", "Introduction"]:
        raise SystemExit(f"Outline order around the preface is {titles[pivot:pivot + 4]}")
    if titles[pivot + 4] != "Part 1 – Statistics":
        raise SystemExit(f"Outline does not open the chapters with Part 1 – Statistics ({titles[pivot + 4]!r})")
    if "Part 2 – Psychostatistics" not in titles or "Chapter 10 – Psychophysics" not in titles or "Chapter 11 – Cognitive models" not in titles:
        raise SystemExit("Outline is missing Psychostatistics, Chapter 10, or Chapter 11")
    ack_index = page_index(check, named(check, "dest-acknowledgements"))
    ack_page = check.pages[ack_index]
    ack_text = page_prose(ack_page)
    ack_sentence = "I would like to thank all contributors, and my students, for the valuable feedback they have given me."
    if "Acknowledgements" not in ack_text or ack_sentence not in ack_text:
        raise SystemExit(f"Acknowledgements page {ack_index + 1} does not carry the author’s sentence")
    if "Visual Demonstrations of Statistical Concepts" in ack_text:
        raise SystemExit("Acknowledgements page has a running head")
    if not any(line.strip() and set(line.strip()) <= set("ivx") for line in (ack_page.extract_text() or "").splitlines()):
        raise SystemExit("Acknowledgements folio is not roman")
    about_index = page_index(check, named(check, "dest-about-author"))
    if about_index != ack_index + 1:
        raise SystemExit(f"About the author is page {about_index + 1}, not the page after Acknowledgements")
    about_page = check.pages[about_index]
    about_text = page_prose(about_page)
    about_first = "Yiu Hong Ko is an Assistant Lecturer in the Department of Social Sciences at Hong Kong Metropolitan University. He received his BSSc in Social Work from the Chinese University of Hong Kong and a jointly awarded Ph.D. in psychology and cognitive neuroscience from the University of Melbourne and the University of Cologne. His research focuses on metacognition, decision confidence, and the cognitive and neural basis of decision making. He is also a Registered Social Worker (RSW) in Hong Kong."
    about_second = "He develops interactive teaching materials for statistics and research methods, including the Project Viz library from which this book is drawn."
    heading_at = about_text.find("About the author")
    first_at = about_text.find(about_first)
    second_at = about_text.find(about_second)
    if not (0 <= heading_at < first_at < second_at):
        raise SystemExit(f"About the author page {about_index + 1} does not carry the author’s two paragraphs")
    if ack_sentence in about_text:
        raise SystemExit("About the author page repeats the acknowledgements")
    if "Visual Demonstrations of Statistical Concepts" in about_text:
        raise SystemExit("About the author page has a running head")
    if not any(line.strip() and set(line.strip()) <= set("ivx") for line in (about_page.extract_text() or "").splitlines()):
        raise SystemExit("About the author folio is not roman")
    contents_text = page_prose(check.pages[page_headed(check, "Contents")])
    preface_at = contents_text.find("Preface")
    ack_at = contents_text.find("Acknowledgements")
    about_at = contents_text.find("About the author")
    intro_at = contents_text.find("Introduction")
    if not (0 <= preface_at < ack_at < intro_at):
        raise SystemExit("Contents does not list Acknowledgements after Preface")
    if not (ack_at < about_at < intro_at):
        raise SystemExit("Contents does not list About the author after Acknowledgements")
    if any(title.startswith("Figure ") for title in titles):
        raise SystemExit("Outline lists individual figures")

    print(f"pages {len(check.pages)}")
    print(f"boxes {boxes}")
    print(f"uri-links {len(uris)} site {site} cc {cc} orcid {orcid} doi {doi}")
    print(f"internal-links {len(gotos)}")
    print("samples " + "; ".join(landed))
    print("outline " + " | ".join(titles[:12]))
    cover = (check.pages[0].extract_text() or "").replace("\n", " | ")
    print(cover)


if __name__ == "__main__":
    main()
