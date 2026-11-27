"""Build blinkit_item_lines.csv (one row per product per order) from the raw order
responses saved by details.py in blinkit_raw_responses/.  Offline, no browser needed.

Columns: Order ID, Cart ID, Placed, Date, Name, Pack, Qty, MRP Total, Paid Total, Unit Price
"""
import csv
import glob
import os
import re
from datetime import date, datetime, timedelta

HERE = os.path.dirname(os.path.abspath(__file__))
RAW_DIR = os.path.join(HERE, "blinkit_raw_responses")
OUT = os.path.join(HERE, "blinkit_item_lines.csv")
DETAILS = os.path.join(HERE, "blinkit_order_details.csv")
FIELDS = ["Order ID", "Cart ID", "Placed", "Date", "Name", "Pack", "Qty", "MRP Total", "Paid Total", "Unit Price"]

MONTHS = {m: i + 1 for i, m in enumerate(
    ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"])}
PLACED_RE = re.compile(r"placed (on [A-Za-z]{3}, \d{1,2} [A-Za-z]{3}'\d{2}[^\"\\]{0,12}|today[^\"\\]{0,12}|yesterday[^\"\\]{0,12})")


def clean(txt):
    return txt.replace('\\"', '"').replace("\\\\", "\\").replace("\\u0026", "&").replace("\\u003c", "<").replace("\\u003e", ">")


def amounts(s):
    return [float(x.replace(",", "")) for x in re.findall(r"\u20b9\s*([\d,]+(?:\.\d+)?)", s)]


def resolve_date(placed, base):
    p = placed.lower()
    m = re.search(r"(\d{1,2})\s+([a-z]{3})'(\d{2})", p)
    if m and m.group(2) in MONTHS:
        return date(2000 + int(m.group(3)), MONTHS[m.group(2)], int(m.group(1)))
    if "yesterday" in p:
        return base - timedelta(days=1)
    return base  # "today" = the day the order page was scraped


def main():
    rows = []
    active_orders = None
    if os.path.exists(DETAILS):
        with open(DETAILS, newline="", encoding="utf-8-sig") as fh:
            active_orders = {row["Order ID"] for row in csv.DictReader(fh)}
    files = sorted(glob.glob(os.path.join(RAW_DIR, "*.json")))
    for f in files:
        name = os.path.basename(f)[:-5]
        if "_" not in name:
            continue
        order_id, cart_id = name.split("_", 1)
        if active_orders is not None and order_id not in active_orders:
            continue
        base = datetime.fromtimestamp(os.path.getmtime(f)).date()
        with open(f, encoding="utf-8") as file:
            txt = clean(file.read())

        pm = PLACED_RE.search(txt)
        placed = ("placed " + pm.group(1)).strip() if pm else ""
        d = resolve_date(placed, base) if placed else base

        seen = set()
        for m in re.finditer(r'"title":\{"text":"([^"]+)"', txt):
            seg = txt[m.start(): m.start() + 700]
            s1 = re.search(r'"subtitle1":\{"text":"([^"]*)"', seg)
            s3 = re.search(r'"subtitle3":\{"text":"([^"]*)"', seg)
            if not (s1 and s3):
                continue
            q = re.match(r"^(.*?)\s*x\s*(\d+)$", s1.group(1).strip())
            if not q:
                continue
            amts = amounts(s3.group(1))
            if not amts:
                continue
            paid = amts[-1]
            mrp = amts[0] if len(amts) > 1 else paid
            qty = int(q.group(2))
            key = (m.group(1), s1.group(1), paid)
            if key in seen:
                continue
            seen.add(key)
            rows.append({
                "Order ID": order_id,
                "Cart ID": cart_id,
                "Placed": placed,
                "Date": d.isoformat(),
                "Name": m.group(1).strip(),
                "Pack": q.group(1).strip(),
                "Qty": qty,
                "MRP Total": f"{mrp:.2f}",
                "Paid Total": f"{paid:.2f}",
                "Unit Price": f"{paid / qty:.2f}" if qty else f"{paid:.2f}",
            })

    with open(OUT, "w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=FIELDS)
        w.writeheader()
        w.writerows(rows)

    orders = len({r["Order ID"] for r in rows})
    print(f"Item lines: {len(rows)} rows from {orders} orders -> {OUT}")


if __name__ == "__main__":
    main()
