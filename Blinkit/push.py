"""Push blinkit_order_details.csv to the deployed app.
Usage: set APP_URL and IMPORT_SECRET, then: python push.py
  PowerShell: $env:APP_URL="https://your-app.vercel.app"; $env:IMPORT_SECRET="..."; python push.py
"""
import csv, json, os, re, sys, urllib.request

APP_URL = os.environ.get("APP_URL", "http://localhost:3000").rstrip("/")
SECRET = os.environ.get("IMPORT_SECRET", "")
CSV_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "blinkit_order_details.csv")


def amount(v):
    m = re.sub(r"[^0-9.]", "", v or "")
    try:
        return abs(float(m))
    except ValueError:
        return 0.0


orders = []
with open(CSV_PATH, newline="", encoding="utf-8") as f:
    for r in csv.DictReader(f):
        orders.append({
            "orderId": r.get("Order ID", ""),
            "cartId": r.get("Cart ID", ""),
            "blinkitOrder": r.get("Blinkit Order") or r.get("Order ID", ""),
            "placed": r.get("Placed", ""),
            "payment": r.get("Payment") or "Paid via Blinkit",
            "mrp": amount(r.get("MRP")),
            "discount": amount(r.get("Product Discount")),
            "itemTotal": amount(r.get("Item Total")),
            "billTotal": amount(r.get("Bill Total")),
            "items": r.get("Items") or "Pantry Supplies",
            "url": r.get("URL", ""),
        })

req = urllib.request.Request(
    f"{APP_URL}/api/blinkit/import",
    data=json.dumps({"orders": orders}).encode(),
    headers={"Content-Type": "application/json", "x-import-key": SECRET},
    method="POST",
)
try:
    with urllib.request.urlopen(req, timeout=280) as res:
        print(res.read().decode())
except urllib.error.HTTPError as e:
    print("Failed:", e.code, e.read().decode())
    sys.exit(1)
