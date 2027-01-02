#!/usr/bin/env python3
"""Rasterize the Project Viz icon from favicon.svg.

Writes the tab, Apple touch, manifest, maskable, and Capacitor launcher
PNGs. The Viz mark uses the C1 colours: V blue, i teal, z amber. Requires cairosvg and Pillow:

    python3 scripts/build_icons.py
"""

from __future__ import annotations

import io
from pathlib import Path

import cairosvg
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
FAVICON = ROOT / "favicon.svg"

# Same Viz crop as favicon.svg, with more padding and no tile border so a
# maskable launcher can crop the outer 20% without clipping the mark.
MASKABLE_SVG = """<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="430.2 -248.3 742.4 742.4">
  <rect x="430.2" y="-248.3" width="742.4" height="742.4" fill="#ffffff"/>
  <g fill="none" stroke-width="8" stroke-linecap="round" stroke-linejoin="round">
    <path stroke="#2563eb" d="M577.27 26.49 L624.5 26.51 M787.5 26.51 L745.5 26.5 M787.5 26.51 L693.24 229.36 M675.7 179.24 L624.5 26.51 M675.7 179.24 L745.5 26.5 M645.13 229.45 L577.27 26.49 M645.13 229.45 L693.24 229.36"/>
    <path stroke="#0f766e" d="M850 75.49 L816.27 75.49 M850 75.49 L815.88 229.4 M781 229.48 L816.27 75.49 M815.88 229.4 L781 229.48"/>
    <path stroke="#b45309" d="M1025.5 75.51 L891.39 75.39 M887.73 105.89 L891.39 75.39 M887.73 105.89 L960.31 106 M1004.13 199.47 L919.48 199.48 M993.61 229.39 L1004.13 199.47 M993.61 229.39 L853.75 229.37"/>
    <path stroke="#b45309" d="M1025.5 75.51 C1024.77 77.37 1022.82 83.33 1021.12 86.71 C1019.41 90.08 1017.06 92.58 1015.26 95.74 C1013.45 98.91 1012.53 102.63 1010.29 105.71 C1008.04 108.79 1004.67 111.5 1001.78 114.22 C998.9 116.93 995.63 119.2 992.99 122.01 C990.34 124.83 988.5 128.17 985.9 131.1 C983.3 134.04 980.23 136.77 977.39 139.61 C974.56 142.44 971.72 145.28 968.89 148.11 C966.05 150.95 963.1 153.73 960.38 156.62 C957.67 159.5 955.3 162.53 952.59 165.41 C949.87 168.3 946.8 171.03 944.08 173.92 C941.37 176.8 939.05 179.94 936.29 182.71 C933.53 185.48 930.32 187.74 927.52 190.54 C924.72 193.33 920.82 197.99 919.48 199.48 M960.31 106 C958.96 107.45 954.95 111.84 952.21 114.7 C949.47 117.56 946.53 120.29 943.86 123.14 C941.18 126 938.85 128.99 936.16 131.84 C933.48 134.69 930.56 137.44 927.76 140.24 C924.96 143.04 922.04 145.79 919.36 148.64 C916.68 151.49 914.35 154.48 911.67 157.33 C908.99 160.18 906.07 162.93 903.27 165.73 C900.47 168.53 897.55 171.28 894.87 174.13 C892.18 176.98 889.86 179.98 887.17 182.83 C884.49 185.68 881.57 188.43 878.77 191.23 C875.97 194.03 872.82 196.68 870.37 199.63 C867.92 202.58 865.91 205.69 864.09 208.91 C862.28 212.13 861.2 215.55 859.47 218.96 C857.75 222.37 854.7 227.63 853.75 229.37"/>
  </g>
  <g fill="#0f766e">
    <path d="M837.8 18.1 C838.1 26.4 837.9 28.1 836.8 27.4 C836.1 27 832.2 24.5 828.3 21.8 L821 16.9 L819 20.2 L817.1 23.4 L825.5 27.8 C830.2 30.2 834 32.6 834 33.1 C834 33.6 830.3 35.8 825.8 38.1 C821.2 40.4 817.3 42.4 817.2 42.5 C816.7 43 820.3 49 821 49 C821.3 49 824.9 46.7 829 44 C833.1 41.3 836.9 39 837.4 39 C837.8 39 838.1 43.3 837.8 48.5 L837.4 58 L841.2 58 L845 58 L844.3 47.9 L843.7 37.8 L850.6 42.2 C862.1 49.6 861.7 49.5 863.5 45.9 C864.4 44.2 865 42.7 864.8 42.5 C864.6 42.4 861.4 40.6 857.5 38.7 C845.5 32.7 845.6 33.1 856 28 C860.9 25.6 865 23.4 865 23.3 C865 23 863.4 20.2 861.4 17.2 C861.3 17 857.3 19.4 852.4 22.5 L843.7 28.2 L844.3 18.1 L844.9 8 L841.2 8 L837.5 8 L837.8 18.1 Z"/>
  </g>
  <g fill="#2563eb">
    <circle cx="577.27" cy="26.49" r="12"/>
    <circle cx="624.5" cy="26.51" r="12"/>
    <circle cx="745.5" cy="26.5" r="12"/>
    <circle cx="787.5" cy="26.51" r="12"/>
    <circle cx="675.7" cy="179.24" r="12"/>
    <circle cx="645.13" cy="229.45" r="12"/>
    <circle cx="693.24" cy="229.36" r="12"/>
  </g>
  <g fill="#0f766e">
    <circle cx="816.27" cy="75.49" r="12"/>
    <circle cx="850" cy="75.49" r="12"/>
    <circle cx="781" cy="229.48" r="12"/>
    <circle cx="815.88" cy="229.4" r="12"/>
  </g>
  <g fill="#b45309">
    <circle cx="891.39" cy="75.39" r="12"/>
    <circle cx="1025.5" cy="75.51" r="12"/>
    <circle cx="887.73" cy="105.89" r="12"/>
    <circle cx="960.31" cy="106" r="12"/>
    <circle cx="919.48" cy="199.48" r="12"/>
    <circle cx="1004.13" cy="199.47" r="12"/>
    <circle cx="853.75" cy="229.37" r="12"/>
    <circle cx="993.61" cy="229.39" r="12"/>
  </g>
</svg>
"""

# Home-screen and app icons: same crop as the favicon, without the tile
# border, so iOS and Android rounding does not clip a square frame.
HOME_SVG = """<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="548.87 -129.68 505.03 505.03">
  <rect x="548.87" y="-129.68" width="505.03" height="505.03" fill="#ffffff"/>
  <g fill="none" stroke-width="8" stroke-linecap="round" stroke-linejoin="round">
    <path stroke="#2563eb" d="M577.27 26.49 L624.5 26.51 M787.5 26.51 L745.5 26.5 M787.5 26.51 L693.24 229.36 M675.7 179.24 L624.5 26.51 M675.7 179.24 L745.5 26.5 M645.13 229.45 L577.27 26.49 M645.13 229.45 L693.24 229.36"/>
    <path stroke="#0f766e" d="M850 75.49 L816.27 75.49 M850 75.49 L815.88 229.4 M781 229.48 L816.27 75.49 M815.88 229.4 L781 229.48"/>
    <path stroke="#b45309" d="M1025.5 75.51 L891.39 75.39 M887.73 105.89 L891.39 75.39 M887.73 105.89 L960.31 106 M1004.13 199.47 L919.48 199.48 M993.61 229.39 L1004.13 199.47 M993.61 229.39 L853.75 229.37"/>
    <path stroke="#b45309" d="M1025.5 75.51 C1024.77 77.37 1022.82 83.33 1021.12 86.71 C1019.41 90.08 1017.06 92.58 1015.26 95.74 C1013.45 98.91 1012.53 102.63 1010.29 105.71 C1008.04 108.79 1004.67 111.5 1001.78 114.22 C998.9 116.93 995.63 119.2 992.99 122.01 C990.34 124.83 988.5 128.17 985.9 131.1 C983.3 134.04 980.23 136.77 977.39 139.61 C974.56 142.44 971.72 145.28 968.89 148.11 C966.05 150.95 963.1 153.73 960.38 156.62 C957.67 159.5 955.3 162.53 952.59 165.41 C949.87 168.3 946.8 171.03 944.08 173.92 C941.37 176.8 939.05 179.94 936.29 182.71 C933.53 185.48 930.32 187.74 927.52 190.54 C924.72 193.33 920.82 197.99 919.48 199.48 M960.31 106 C958.96 107.45 954.95 111.84 952.21 114.7 C949.47 117.56 946.53 120.29 943.86 123.14 C941.18 126 938.85 128.99 936.16 131.84 C933.48 134.69 930.56 137.44 927.76 140.24 C924.96 143.04 922.04 145.79 919.36 148.64 C916.68 151.49 914.35 154.48 911.67 157.33 C908.99 160.18 906.07 162.93 903.27 165.73 C900.47 168.53 897.55 171.28 894.87 174.13 C892.18 176.98 889.86 179.98 887.17 182.83 C884.49 185.68 881.57 188.43 878.77 191.23 C875.97 194.03 872.82 196.68 870.37 199.63 C867.92 202.58 865.91 205.69 864.09 208.91 C862.28 212.13 861.2 215.55 859.47 218.96 C857.75 222.37 854.7 227.63 853.75 229.37"/>
  </g>
  <g fill="#0f766e">
    <path d="M837.8 18.1 C838.1 26.4 837.9 28.1 836.8 27.4 C836.1 27 832.2 24.5 828.3 21.8 L821 16.9 L819 20.2 L817.1 23.4 L825.5 27.8 C830.2 30.2 834 32.6 834 33.1 C834 33.6 830.3 35.8 825.8 38.1 C821.2 40.4 817.3 42.4 817.2 42.5 C816.7 43 820.3 49 821 49 C821.3 49 824.9 46.7 829 44 C833.1 41.3 836.9 39 837.4 39 C837.8 39 838.1 43.3 837.8 48.5 L837.4 58 L841.2 58 L845 58 L844.3 47.9 L843.7 37.8 L850.6 42.2 C862.1 49.6 861.7 49.5 863.5 45.9 C864.4 44.2 865 42.7 864.8 42.5 C864.6 42.4 861.4 40.6 857.5 38.7 C845.5 32.7 845.6 33.1 856 28 C860.9 25.6 865 23.4 865 23.3 C865 23 863.4 20.2 861.4 17.2 C861.3 17 857.3 19.4 852.4 22.5 L843.7 28.2 L844.3 18.1 L844.9 8 L841.2 8 L837.5 8 L837.8 18.1 Z"/>
  </g>
  <g fill="#2563eb">
    <circle cx="577.27" cy="26.49" r="12"/>
    <circle cx="624.5" cy="26.51" r="12"/>
    <circle cx="745.5" cy="26.5" r="12"/>
    <circle cx="787.5" cy="26.51" r="12"/>
    <circle cx="675.7" cy="179.24" r="12"/>
    <circle cx="645.13" cy="229.45" r="12"/>
    <circle cx="693.24" cy="229.36" r="12"/>
  </g>
  <g fill="#0f766e">
    <circle cx="816.27" cy="75.49" r="12"/>
    <circle cx="850" cy="75.49" r="12"/>
    <circle cx="781" cy="229.48" r="12"/>
    <circle cx="815.88" cy="229.4" r="12"/>
  </g>
  <g fill="#b45309">
    <circle cx="891.39" cy="75.39" r="12"/>
    <circle cx="1025.5" cy="75.51" r="12"/>
    <circle cx="887.73" cy="105.89" r="12"/>
    <circle cx="960.31" cy="106" r="12"/>
    <circle cx="919.48" cy="199.48" r="12"/>
    <circle cx="1004.13" cy="199.47" r="12"/>
    <circle cx="853.75" cy="229.37" r="12"/>
    <circle cx="993.61" cy="229.39" r="12"/>
  </g>
</svg>
"""

# Adaptive foreground: mark in the inner safe zone, transparent outside.
FOREGROUND_SVG = """<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="430.2 -248.3 742.4 742.4">
  <g fill="none" stroke-width="8" stroke-linecap="round" stroke-linejoin="round">
    <path stroke="#2563eb" d="M577.27 26.49 L624.5 26.51 M787.5 26.51 L745.5 26.5 M787.5 26.51 L693.24 229.36 M675.7 179.24 L624.5 26.51 M675.7 179.24 L745.5 26.5 M645.13 229.45 L577.27 26.49 M645.13 229.45 L693.24 229.36"/>
    <path stroke="#0f766e" d="M850 75.49 L816.27 75.49 M850 75.49 L815.88 229.4 M781 229.48 L816.27 75.49 M815.88 229.4 L781 229.48"/>
    <path stroke="#b45309" d="M1025.5 75.51 L891.39 75.39 M887.73 105.89 L891.39 75.39 M887.73 105.89 L960.31 106 M1004.13 199.47 L919.48 199.48 M993.61 229.39 L1004.13 199.47 M993.61 229.39 L853.75 229.37"/>
    <path stroke="#b45309" d="M1025.5 75.51 C1024.77 77.37 1022.82 83.33 1021.12 86.71 C1019.41 90.08 1017.06 92.58 1015.26 95.74 C1013.45 98.91 1012.53 102.63 1010.29 105.71 C1008.04 108.79 1004.67 111.5 1001.78 114.22 C998.9 116.93 995.63 119.2 992.99 122.01 C990.34 124.83 988.5 128.17 985.9 131.1 C983.3 134.04 980.23 136.77 977.39 139.61 C974.56 142.44 971.72 145.28 968.89 148.11 C966.05 150.95 963.1 153.73 960.38 156.62 C957.67 159.5 955.3 162.53 952.59 165.41 C949.87 168.3 946.8 171.03 944.08 173.92 C941.37 176.8 939.05 179.94 936.29 182.71 C933.53 185.48 930.32 187.74 927.52 190.54 C924.72 193.33 920.82 197.99 919.48 199.48 M960.31 106 C958.96 107.45 954.95 111.84 952.21 114.7 C949.47 117.56 946.53 120.29 943.86 123.14 C941.18 126 938.85 128.99 936.16 131.84 C933.48 134.69 930.56 137.44 927.76 140.24 C924.96 143.04 922.04 145.79 919.36 148.64 C916.68 151.49 914.35 154.48 911.67 157.33 C908.99 160.18 906.07 162.93 903.27 165.73 C900.47 168.53 897.55 171.28 894.87 174.13 C892.18 176.98 889.86 179.98 887.17 182.83 C884.49 185.68 881.57 188.43 878.77 191.23 C875.97 194.03 872.82 196.68 870.37 199.63 C867.92 202.58 865.91 205.69 864.09 208.91 C862.28 212.13 861.2 215.55 859.47 218.96 C857.75 222.37 854.7 227.63 853.75 229.37"/>
  </g>
  <g fill="#0f766e">
    <path d="M837.8 18.1 C838.1 26.4 837.9 28.1 836.8 27.4 C836.1 27 832.2 24.5 828.3 21.8 L821 16.9 L819 20.2 L817.1 23.4 L825.5 27.8 C830.2 30.2 834 32.6 834 33.1 C834 33.6 830.3 35.8 825.8 38.1 C821.2 40.4 817.3 42.4 817.2 42.5 C816.7 43 820.3 49 821 49 C821.3 49 824.9 46.7 829 44 C833.1 41.3 836.9 39 837.4 39 C837.8 39 838.1 43.3 837.8 48.5 L837.4 58 L841.2 58 L845 58 L844.3 47.9 L843.7 37.8 L850.6 42.2 C862.1 49.6 861.7 49.5 863.5 45.9 C864.4 44.2 865 42.7 864.8 42.5 C864.6 42.4 861.4 40.6 857.5 38.7 C845.5 32.7 845.6 33.1 856 28 C860.9 25.6 865 23.4 865 23.3 C865 23 863.4 20.2 861.4 17.2 C861.3 17 857.3 19.4 852.4 22.5 L843.7 28.2 L844.3 18.1 L844.9 8 L841.2 8 L837.5 8 L837.8 18.1 Z"/>
  </g>
  <g fill="#2563eb">
    <circle cx="577.27" cy="26.49" r="12"/>
    <circle cx="624.5" cy="26.51" r="12"/>
    <circle cx="745.5" cy="26.5" r="12"/>
    <circle cx="787.5" cy="26.51" r="12"/>
    <circle cx="675.7" cy="179.24" r="12"/>
    <circle cx="645.13" cy="229.45" r="12"/>
    <circle cx="693.24" cy="229.36" r="12"/>
  </g>
  <g fill="#0f766e">
    <circle cx="816.27" cy="75.49" r="12"/>
    <circle cx="850" cy="75.49" r="12"/>
    <circle cx="781" cy="229.48" r="12"/>
    <circle cx="815.88" cy="229.4" r="12"/>
  </g>
  <g fill="#b45309">
    <circle cx="891.39" cy="75.39" r="12"/>
    <circle cx="1025.5" cy="75.51" r="12"/>
    <circle cx="887.73" cy="105.89" r="12"/>
    <circle cx="960.31" cy="106" r="12"/>
    <circle cx="919.48" cy="199.48" r="12"/>
    <circle cx="1004.13" cy="199.47" r="12"/>
    <circle cx="853.75" cy="229.37" r="12"/>
    <circle cx="993.61" cy="229.39" r="12"/>
  </g>
</svg>
"""

ANDROID_LAUNCHER = {
    "mdpi": 48,
    "hdpi": 72,
    "xhdpi": 96,
    "xxhdpi": 144,
    "xxxhdpi": 192,
}
ANDROID_FOREGROUND = {
    "mdpi": 108,
    "hdpi": 162,
    "xhdpi": 216,
    "xxhdpi": 324,
    "xxxhdpi": 432,
}


def render_svg(svg: str | Path, size: int) -> Image.Image:
    if isinstance(svg, Path):
        png = cairosvg.svg2png(url=str(svg), output_width=size, output_height=size)
    else:
        png = cairosvg.svg2png(bytestring=svg.encode("utf-8"), output_width=size, output_height=size)
    return Image.open(io.BytesIO(png)).convert("RGBA")


def save_png(image: Image.Image, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path, format="PNG")


def round_icon(image: Image.Image) -> Image.Image:
    size = image.size[0]
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, size - 1, size - 1), fill=255)
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(image, mask=mask)
    return out


def main() -> int:
    icons = ROOT / "icons"
    icons.mkdir(exist_ok=True)

    save_png(render_svg(HOME_SVG, 180).convert("RGB"), ROOT / "apple-touch-icon.png")
    save_png(render_svg(HOME_SVG, 192), icons / "icon-192.png")
    save_png(render_svg(HOME_SVG, 512), icons / "icon-512.png")
    save_png(render_svg(MASKABLE_SVG, 192), icons / "icon-192-maskable.png")
    save_png(render_svg(MASKABLE_SVG, 512), icons / "icon-512-maskable.png")

    favicon_png = render_svg(FAVICON, 48)
    favicon_png.save(ROOT / "favicon.ico", format="ICO", sizes=[(16, 16), (32, 32), (48, 48)])

    ios_icon = ROOT / "native-app/ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png"
    save_png(render_svg(HOME_SVG, 1024).convert("RGB"), ios_icon)

    android_res = ROOT / "native-app/android/app/src/main/res"
    for density, size in ANDROID_LAUNCHER.items():
        tile = render_svg(HOME_SVG, size)
        save_png(tile, android_res / f"mipmap-{density}/ic_launcher.png")
        save_png(round_icon(render_svg(MASKABLE_SVG, size)), android_res / f"mipmap-{density}/ic_launcher_round.png")
    for density, size in ANDROID_FOREGROUND.items():
        save_png(render_svg(FOREGROUND_SVG, size), android_res / f"mipmap-{density}/ic_launcher_foreground.png")

    print("Wrote Project Viz icons.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
