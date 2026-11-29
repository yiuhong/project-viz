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


def named(reader, name):
    found = None
    for key, value in reader.named_destinations.items():
        if str(key).lstrip("/") == name:
            found = value
            break
    if found is None:
        raise SystemExit(f"Missing named destination {name}")
    return found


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


def main():
    pdf_path, outline_path, links_path = sys.argv[1], sys.argv[2], sys.argv[3]
    outline = json.loads(open(outline_path, encoding="utf-8").read())
    expected_links = json.loads(open(links_path, encoding="utf-8").read())
    reader = PdfReader(pdf_path)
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
        "dest-section-1-1": "Center and spread",
        "dest-demo-1-1-1": "Mean, Median, and Mode",
        "fig-2-3-3": "Chi-Square Distribution",
        "fig-4-1-4a": "One binary predictor",
        "dest-introduction": "Introduction",
    }
    landed = []
    for name, snippet in samples.items():
        index = page_index(check, named(check, name))
        text = check.pages[index].extract_text() or ""
        if snippet not in text:
            raise SystemExit(f"{name} lands on page {index + 1}, which does not contain {snippet!r}")
        landed.append(f"{name} -> page {index + 1}")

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
              "List of demonstrations", "List of figures", "Preface", "Introduction",
              "Chapter 1 – Describing data", "1.1 Center and spread", "4.1 Association",
              "Glossary", "Notation and formulas"]
    for title in needed:
        if title not in titles:
            raise SystemExit(f"Outline is missing {title}")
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
