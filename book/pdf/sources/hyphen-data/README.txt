English hyphenation dictionaries for the book PDF build.

hyph-en-gb.hyb and hyph-en-us.hyb are the English dictionaries from the
Chromium hyphenation component, version 120.0.6050.0. Headless Chrome
honours hyphens: auto only when this component is installed.
book/pdf/chrome.mjs copies this folder into the temporary Chrome profile
before measuring pages and before printing.

The manifest version must stay a directory name Chrome can load
(hyphen-data/120.0.6050.0/).
