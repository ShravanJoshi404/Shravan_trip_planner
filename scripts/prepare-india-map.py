"""Regenerate bundled SVG paths from the pinned, MIT-licensed boundary source.
Run: python scripts/prepare-india-map.py
Uses only Python's standard library. Does not fetch code or install dependencies.
"""
import json
import math
import re
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

REVISION = "db2745512365d194a7c4cabdf7ded79e1c777922"
URL = f"https://raw.githubusercontent.com/nikhilsawantse/india-map-studio/{REVISION}/assets/maps/india-states.svg"
ROOT = Path(__file__).resolve().parents[1]
# Positions are in the source SVG coordinate system. Small regions have callouts.
LABELS = {
    "andaman-and-nicobar-islands": (845, 1120, ["Andaman &", "Nicobar Islands"]),
    "andhra-pradesh": (470, 805, ["Andhra", "Pradesh"]),
    "arunachal-pradesh": (915, 285, ["Arunachal", "Pradesh"]),
    "assam": (810, 416, ["Assam"]),
    "bihar": (592, 438, ["Bihar"]),
    "chandigarh": (90, 305, ["Chandigarh"]),
    "chhattisgarh": (482, 604, ["Chhattisgarh"]),
    "dadra-and-nagar-haveli-and-daman-and-diu": (38, 680, ["Dadra & Nagar Haveli", "and Daman & Diu"]),
    "delhi": (95, 390, ["Delhi"]),
    "goa": (90, 790, ["Goa"]),
    "gujarat": (132, 558, ["Gujarat"]),
    "haryana": (105, 350, ["Haryana"]),
    "himachal-pradesh": (455, 180, ["Himachal", "Pradesh"]),
    "jammu-and-kashmir": (130, 126, ["Jammu &", "Kashmir"]),
    "jharkhand": (588, 518, ["Jharkhand"]),
    "karnataka": (285, 815, ["Karnataka"]),
    "kerala": (160, 1050, ["Kerala"]),
    "ladakh": (330, 94, ["Ladakh"]),
    "lakshadweep": (-12, 1090, ["Lakshadweep"]),
    "madhya-pradesh": (365, 524, ["Madhya", "Pradesh"]),
    "maharashtra": (300, 657, ["Maharashtra"]),
    "manipur": (1050, 480, ["Manipur"]),
    "meghalaya": (665, 490, ["Meghalaya"]),
    "mizoram": (1040, 565, ["Mizoram"]),
    "nagaland": (1060, 400, ["Nagaland"]),
    "odisha": (570, 630, ["Odisha"]),
    "puducherry": (570, 958, ["Puducherry"]),
    "punjab": (135, 235, ["Punjab"]),
    "rajasthan": (215, 420, ["Rajasthan"]),
    "sikkim": (645, 325, ["Sikkim"]),
    "tamil-nadu": (365, 959, ["Tamil", "Nadu"]),
    "telangana": (390, 706, ["Telangana"]),
    "tripura": (850, 650, ["Tripura"]),
    "uttar-pradesh": (455, 404, ["Uttar", "Pradesh"]),
    "uttarakhand": (520, 265, ["Uttarakhand"]),
    "west-bengal": (705, 595, ["West", "Bengal"]),
}
CALLOUTS = {
    "arunachal-pradesh": (878, 355), "chandigarh": (312, 269),
    "dadra-and-nagar-haveli-and-daman-and-diu": (195, 632),
    "delhi": (321, 345), "goa": (225, 795), "haryana": (280, 325),
    "himachal-pradesh": (331, 231), "jammu-and-kashmir": (254, 161),
    "kerala": (293, 956), "manipur": (849, 483), "meghalaya": (765, 451),
    "mizoram": (819, 536), "nagaland": (862, 435), "puducherry": (403, 910),
    "punjab": (263, 256), "sikkim": (680, 382), "tripura": (784, 515),
    "uttarakhand": (391, 288), "west-bengal": (665, 537),
    "andhra-pradesh": (427, 788),
}

def simplify(points, tolerance=0.45):
    """Douglas-Peucker for each ring; outlines deviate by under half a source pixel."""
    if len(points) < 5:
        return points
    a, b = points[0], points[-1]
    dx, dy = b[0] - a[0], b[1] - a[1]
    denominator = dx * dx + dy * dy
    distances = []
    for p in points[1:-1]:
        t = max(0, min(1, ((p[0] - a[0])*dx + (p[1] - a[1])*dy) / denominator)) if denominator else 0
        distances.append((p[0] - a[0] - t*dx)**2 + (p[1] - a[1] - t*dy)**2)
    index = max(range(len(distances)), key=distances.__getitem__) + 1
    if distances[index - 1] > tolerance*tolerance:
        return simplify(points[:index+1], tolerance)[:-1] + simplify(points[index:], tolerance)
    return [a, b]

def centroid(ring):
    total = cx = cy = 0
    for a, b in zip(ring, ring[1:] + ring[:1]):
        cross = a[0]*b[1] - b[0]*a[1]
        total += cross
        cx += (a[0] + b[0])*cross
        cy += (a[1] + b[1])*cross
    return (abs(total), [cx / (3*total), cy / (3*total)]) if abs(total) > 0.01 else (0, list(ring[0]))

def number(value):
    return f"{value:.2f}".rstrip("0").rstrip(".")

source = ET.fromstring(urllib.request.urlopen(URL).read())
ns = {"s": "http://www.w3.org/2000/svg"}
regions = []
for group in source.findall("s:g", ns):
    slug = group.attrib["data-slug"]
    paths = [p.attrib["d"] for p in group.findall("s:path", ns)]
    rings = []
    for path in paths:
        if re.sub(r"[MLZmlz\d.\s,-]", "", path):
            raise ValueError("Source changed: unsupported SVG command")
        for subpath in re.findall(r"M([^M]+)", path):
            values = [float(n) for n in re.findall(r"-?\d+(?:\.\d+)?", subpath)]
            ring = list(zip(values[::2], values[1::2]))
            if ring:
                rings.append(ring)
    # Move Lakshadweep to a framed inset; other regions retain source coordinates.
    if slug == "lakshadweep":
        rings = [[(x-225, y+25) for x, y in ring] for ring in rings]
    all_points = [point for ring in rings for point in ring]
    xs, ys = zip(*all_points)
    bounds = [min(xs), min(ys), max(xs)-min(xs), max(ys)-min(ys)]
    center = max((centroid(ring) for ring in rings), key=lambda item: item[0])[1]
    commands = []
    for ring in rings:
        # Split closed rings at a distant vertex before simplifying so they cannot collapse.
        if ring[-1] == ring[0]:
            ring = ring[:-1]
        far = max(range(len(ring)), key=lambda i: math.dist(ring[0], ring[i]))
        simplified = simplify(ring[:far+1])[:-1] + simplify(ring[far:] + [ring[0]])[:-1]
        if len(simplified) < 3:
            simplified = ring
        commands.append("M" + "L".join(f"{number(x)},{number(y)}" for x, y in simplified) + "Z")
    x, y, lines = LABELS[slug]
    regions.append({
        "id": slug, "name": group.attrib["data-state"],
        "kind": "territory" if group.attrib["data-type"] == "Union Territory" else "state",
        "path": "".join(commands), "bounds": [round(v, 2) for v in bounds],
        "center": [round(v, 2) for v in center],
        "label": {"x": x, "y": y, "lines": lines,
                  "anchor": list(CALLOUTS[slug]) if slug in CALLOUTS else None},
        "inset": slug in ("lakshadweep", "andaman-and-nicobar-islands"),
    })
assert len(regions) == 36
assert sum(r["kind"] == "state" for r in regions) == 28
assert len({r["id"] for r in regions}) == 36
target = ROOT / "data" / "india-map.json"
target.write_text(json.dumps(regions, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
print(f"Prepared {len(regions)} regions, {target.stat().st_size:,} bytes.")