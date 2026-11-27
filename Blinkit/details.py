import csv
import json
import os
import re
import time
from datetime import date, datetime, timedelta
from pathlib import Path

from playwright.sync_api import sync_playwright


# ============================================================
# CONFIG
# ============================================================

CDP_URL = "http://127.0.0.1:9222"

INPUT_CSV = "blinkit_orders.csv"
OUTPUT_CSV = os.environ.get("SYNC_OUTPUT", "blinkit_order_details.csv")

RAW_DIR = Path("blinkit_raw_responses")
RAW_DIR.mkdir(exist_ok=True)

BASE_URL = "https://blinkit.com"

# Optional date range (YYYY-MM-DD) passed by the web app via env vars.
MONTHS = {m: i + 1 for i, m in enumerate(
    ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"])}


def _env_date(name):
    v = os.environ.get(name, "").strip()
    try:
        return datetime.strptime(v, "%Y-%m-%d").date() if v else None
    except ValueError:
        return None


RANGE_FROM = _env_date("BLINKIT_FROM")
RANGE_TO = _env_date("BLINKIT_TO")


# Temporary checkpoint: every order id with its status (done + extracted row, or failed).
# A re-run skips finished orders and only retries the failed / missing ones.
PROGRESS_FILE = Path("blinkit_progress.json")
PROGRESS_MAX_AGE = 24 * 3600


def load_skip_ids():
    """Order ids already saved (given by the web app). A placed order never changes."""
    path = os.environ.get("SYNC_SKIP_FILE", "")
    if not path or not os.path.exists(path):
        return set()
    with open(path, encoding="utf-8") as f:
        return {line.strip() for line in f if line.strip()}


def load_progress():
    try:
        if PROGRESS_FILE.exists() and time.time() - PROGRESS_FILE.stat().st_mtime < PROGRESS_MAX_AGE:
            data = json.loads(PROGRESS_FILE.read_text(encoding="utf-8"))
            if isinstance(data.get("orders"), dict):
                return data
    except Exception:
        pass
    return {"orders": {}, "all_ids": []}


def save_progress(progress):
    try:
        PROGRESS_FILE.write_text(json.dumps(progress, ensure_ascii=False), encoding="utf-8")
    except Exception:
        pass


def page_ready(text):
    """True once the order page has rendered both the bill and the 'placed on' line."""
    t = text or ""
    has_amount = bool(re.search(r"bill\s*total\s*[:\-]?\s*\n?\s*₹?\s*\d", t, re.I))
    return has_amount and bool(re.search(r"placed\s+(on|today|yesterday)", t, re.I))


def detail_bodies(responses, order_id):
    """Bodies of this order's own order_details API calls (live responses or saved dicts)."""
    own = re.compile(rf"/v1/layout/order_details/{order_id}(?!\d)")
    bodies = []
    for r in responses:
        try:
            if isinstance(r, dict):
                if own.search(r.get("url", "")):
                    bodies.append(r.get("body") or "")
            elif own.search(r.url):
                bodies.append(r.text())
        except Exception:
            pass
    return bodies


def page_trusted(text, bodies):
    """When Blinkit fails to load an order, its page can show the previously viewed one.
    Trust the page only if its order number appears in this order's own API response."""
    m = re.search(r"\b(ORD[A-Z0-9]{5,})\b", text or "", re.I)
    return page_ready(text) and bool(m) and any(m.group(1) in b for b in bodies)


def placed_to_date(text):
    """'placed on Tue, 01 Sep'26, 9:03 AM' / 'placed today' / 'placed yesterday' -> date or None."""
    t = (text or "").lower()
    m = re.search(r"(\d{1,2})\s+([a-z]{3})[a-z]*'?\s*(\d{2,4})", t)
    if m and m.group(2) in MONTHS:
        y = int(m.group(3))
        y = 2000 + y if y < 100 else y
        try:
            return date(y, MONTHS[m.group(2)], int(m.group(1)))
        except ValueError:
            return None
    if "yesterday" in t:
        return date.today() - timedelta(days=1)
    if "today" in t:
        return date.today()
    return None


# ============================================================
# HELPERS
# ============================================================

def clean_text(value):
    if value is None:
        return ""

    value = str(value)

    value = value.replace("\xa0", " ")

    value = re.sub(r"[ \t]+", " ", value)

    value = re.sub(r"\n\s*\n+", "\n", value)

    return value.strip()


def first_match(patterns, text, flags=re.I | re.S):

    for pattern in patterns:

        match = re.search(pattern, text, flags)

        if match:
            return clean_text(match.group(1))

    return ""


def extract_items(text):

    items = []

    lines = [
        clean_text(x)
        for x in text.splitlines()
    ]

    # Remove empty lines
    lines = [x for x in lines if x]

    # Look around "item in this order"
    start = -1

    for i, line in enumerate(lines):

        if re.search(
            r"\d+\s+item[s]?\s+in\s+this\s+order",
            line,
            re.I
        ):
            start = i
            break

    if start >= 0:

        # Usually the product appears in the next
        # several lines after this heading.
        for line in lines[start + 1:start + 20]:

            # Ignore common headings
            if re.search(
                r"^(bill details|mrp|product discount|item total|"
                r"delivery charges|bill total|order details)$",
                line,
                re.I
            ):
                continue

            if re.search(
                r"^\d+\s*(pc|pcs|piece|pieces|x)\b",
                line,
                re.I
            ):
                continue

            if re.match(
                r"^₹?\s*[\d,]+(?:\.\d+)?$",
                line
            ):
                continue

            if len(line) > 2:

                # Avoid headings
                if line.lower() not in {
                    "download invoice",
                    "order summary"
                }:
                    items.append(line)

    return " | ".join(items[:20])


def extract_from_text(text):

    text = clean_text(text)

    result = {
        "Blinkit Order": "",
        "Placed": "",
        "Payment": "",
        "MRP": "",
        "Product Discount": "",
        "Item Total": "",
        "Delivery Charges": "",
        "Bill Total": "",
        "Items": "",
        "Raw Text": text
    }

    # --------------------------------------------------------
    # Blinkit order / displayed order number
    # --------------------------------------------------------

    result["Blinkit Order"] = first_match([
        r"Order ID\s*[:\-]?\s*(ORD[A-Z0-9]+)",
        r"\b(ORD[A-Z0-9]{5,})\b"
    ], text)

    # --------------------------------------------------------
    # Payment
    # --------------------------------------------------------

    result["Payment"] = first_match([
        r"Payment\s*\n\s*([^\n]+)",
        r"Payment\s*[:\-]\s*([^\n]+)"
    ], text)

    # --------------------------------------------------------
    # Placed
    # --------------------------------------------------------

    result["Placed"] = first_match([
        r"Order placed\s*\n\s*([^\n]+)",
        r"Order placed\s*[:\-]\s*([^\n]+)"
    ], text)

    # --------------------------------------------------------
    # Bill values
    # --------------------------------------------------------

    result["MRP"] = first_match([
        r"\bMRP\s*\n\s*(₹?\s*[\d,]+(?:\.\d+)?)",
        r"\bMRP\s*[:\-]\s*(₹?\s*[\d,]+(?:\.\d+)?)"
    ], text)

    result["Product Discount"] = first_match([
        r"Product discount\s*\n\s*(-?₹?\s*[\d,]+(?:\.\d+)?)",
        r"Product discount\s*[:\-]\s*(-?₹?\s*[\d,]+(?:\.\d+)?)"
    ], text)

    result["Item Total"] = first_match([
        r"Item total\s*\n\s*(₹?\s*[\d,]+(?:\.\d+)?)",
        r"Item total\s*[:\-]\s*(₹?\s*[\d,]+(?:\.\d+)?)"
    ], text)

    result["Delivery Charges"] = first_match([
        r"Delivery charges\s*\n\s*([^\n]+)",
        r"Delivery charges\s*[:\-]\s*([^\n]+)"
    ], text)

    result["Bill Total"] = first_match([
        r"Bill total\s*\n\s*(₹?\s*[\d,]+(?:\.\d+)?)",
        r"Bill total\s*[:\-]\s*(₹?\s*[\d,]+(?:\.\d+)?)"
    ], text)

    result["Items"] = extract_items(text)

    return result


# ============================================================
# LOAD ORDERS
# ============================================================

def load_orders():

    if not os.path.exists(INPUT_CSV):

        raise FileNotFoundError(
            f"❌ {INPUT_CSV} not found."
        )

    orders = []

    with open(
        INPUT_CSV,
        "r",
        encoding="utf-8-sig",
        newline=""
    ) as f:

        reader = csv.DictReader(f)

        for row in reader:

            # Your CSV currently has:
            #
            # Order ID = 2245165776
            # Cart ID  = 3364803081
            #
            # Actual Blinkit URL:
            #
            # /3364803081/2245165776

            order_id = str(
                row.get("Order ID", "")
            ).strip()

            cart_id = str(
                row.get("Cart ID", "")
            ).strip()

            if not order_id or not cart_id:
                continue

            orders.append({
                "Order ID": order_id,
                "Cart ID": cart_id
            })

    return orders


# ============================================================
# MAIN
# ============================================================

def main():

    print(
        "🚀 Blinkit Order Detail Extractor"
    )

    print("=" * 70)

    orders = load_orders()

    print(
        f"📦 Orders loaded: {len(orders)}"
    )

    skip_ids = load_skip_ids()
    if skip_ids:
        total = len(orders)
        orders = [o for o in orders if o["Order ID"] not in skip_ids]
        print(f"⏭️ {total - len(orders)} already saved, {len(orders)} new to read")

    print()

    with sync_playwright() as p:

        # ----------------------------------------------------
        # Connect to existing Chrome
        # ----------------------------------------------------

        print(
            "🔌 Connecting to Chrome on port 9222..."
        )

        browser = p.chromium.connect_over_cdp(
            CDP_URL
        )

        print(
            "✅ Connected to Chrome"
        )

        # ----------------------------------------------------
        # Get existing context
        # ----------------------------------------------------

        if not browser.contexts:

            print(
                "❌ No browser context found."
            )

            raise RuntimeError("No browser context found.")

        context = browser.contexts[0]

        # ----------------------------------------------------
        # Use existing page if available
        # ----------------------------------------------------

        if context.pages:

            page = context.pages[0]

        else:

            page = context.new_page()

        print()

        print(
            "🌐 Current browser URL:"
        )

        print(
            page.url
        )

        print()

        print(
            "⚠️ Make sure this Chrome profile is logged into Blinkit."
        )

        print()

        all_results = []
        older_streak = 0

        progress = load_progress()
        failed_ids = {}
        progress["all_ids"] = [o["Order ID"] for o in orders]
        done_before = sum(
            1 for o in orders
            if progress["orders"].get(o["Order ID"], {}).get("status") == "done"
        )
        print(
            f"🧾 Checkpoint: {done_before} of {len(orders)} orders already done, "
            f"{len(orders) - done_before} to scrape (failed ones are retried)"
        )
        save_progress(progress)

        # ====================================================
        # PROCESS EACH ORDER
        # ====================================================

        for index, order in enumerate(
            orders,
            start=1
        ):

            order_id = order["Order ID"]
            cart_id = order["Cart ID"]

            cached = progress["orders"].get(order_id)
            if cached and cached.get("status") == "done" and cached.get("row"):
                crow = cached["row"]
                try:
                    cdate = date.fromisoformat(crow["Placed"])
                except Exception:
                    cdate = None
                if cdate:
                    print(f"♻️ [{index}/{len(orders)}] {order_id} already done ({cdate}) - skipping")
                    if RANGE_TO and cdate > RANGE_TO:
                        continue
                    if RANGE_FROM and cdate < RANGE_FROM:
                        older_streak += 1
                        if older_streak >= 3:
                            print("🛑 Reached orders older than the selected range.")
                            break
                        continue
                    older_streak = 0
                    all_results.append(crow)
                    continue

            try:

                # If the tab was closed (e.g. user closed it), open a fresh one.
                try:
                    if page.is_closed():
                        raise RuntimeError("closed")
                except Exception:
                    live = [pg for pg in context.pages if not pg.is_closed()]
                    page = live[0] if live else context.new_page()

                # IMPORTANT:
                #
                # Blinkit URL is:
                #
                # /account/orders/CART_ID/ORDER_ID
                #
                url = (
                    f"{BASE_URL}/account/orders/"
                    f"{cart_id}/{order_id}"
                )

                print()
                print("=" * 70)

                print(
                    f"📦 [{index}/{len(orders)}]"
                )

                print(
                    f"Order ID : {order_id}"
                )

                print(
                    f"Cart ID  : {cart_id}"
                )

                print(
                    f"URL      : {url}"
                )

                # ------------------------------------------------
                # Capture responses
                # ------------------------------------------------

                captured_responses = []

                def response_handler(response):

                    try:

                        response_url = response.url

                        # Only capture responses associated
                        # with this order.
                        if (
                            order_id in response_url
                            or cart_id in response_url
                        ):

                            if response.status == 200:

                                captured_responses.append(
                                    response
                                )

                    except Exception:
                        pass

                page.on(
                    "response",
                    response_handler
                )

                # ------------------------------------------------
                # Open page
                # ------------------------------------------------

                try:

                    page.goto(
                        url,
                        wait_until="domcontentloaded",
                        timeout=60000
                    )

                except Exception as e:

                    raise RuntimeError(f"Navigation failed for order {order_id}: {e}") from e

                # Give React time to load
                page.wait_for_timeout(3000)

                # ------------------------------------------------
                # Try network idle
                # ------------------------------------------------

                try:

                    page.wait_for_load_state(
                        "networkidle",
                        timeout=15000
                    )

                except Exception:
                    pass

                # Extra wait for React/API rendering
                page.wait_for_timeout(2000)

                # ------------------------------------------------
                # Get page text
                # ------------------------------------------------

                try:

                    body_text = page.locator(
                        "body"
                    ).inner_text(
                        timeout=10000
                    )

                except Exception:

                    body_text = ""

                body_text = clean_text(
                    body_text
                )

                # Blinkit sometimes serves a shell page ("Currently unavailable")
                # without the order. Reload a few times before giving up.
                for attempt in range(1, 5):
                    if page_trusted(body_text, detail_bodies(captured_responses, order_id)):
                        break
                    print(f"⚠️ Order did not load correctly, reloading (attempt {attempt}/4)...")
                    try:
                        page.wait_for_timeout(4000 * attempt)
                        page.reload(wait_until="domcontentloaded", timeout=60000)
                        try:
                            page.wait_for_load_state("networkidle", timeout=15000)
                        except Exception:
                            pass
                        page.wait_for_timeout(3000)
                        body_text = clean_text(page.locator("body").inner_text(timeout=10000))
                    except Exception:
                        pass

                # Still not loaded: a placed order never changes, so reuse the good
                # copy saved by an earlier sync instead of failing the whole run.
                use_cache = False
                good_page = page_trusted(body_text, detail_bodies(captured_responses, order_id))
                if not good_page:
                    cached_txt = RAW_DIR / f"{order_id}_{cart_id}.txt"
                    cached_json = RAW_DIR / f"{order_id}_{cart_id}.json"
                    try:
                        cached_body = clean_text(cached_txt.read_text(encoding="utf-8")) if cached_txt.exists() else ""
                        saved = json.loads(cached_json.read_text(encoding="utf-8")) if cached_json.exists() else []
                        if page_trusted(cached_body, detail_bodies(saved, order_id)):
                            body_text = cached_body
                            use_cache = True
                            print("♻️ Blinkit did not load this order; using the copy saved earlier.")
                    except Exception:
                        pass
                    if not use_cache:
                        raise ValueError(f"Blinkit did not load order {order_id} correctly")

                # ------------------------------------------------
                # Save page text for debugging
                # ------------------------------------------------

                text_file = (
                    RAW_DIR /
                    f"{order_id}_{cart_id}.txt"
                )

                try:

                    if good_page or not text_file.exists():
                        text_file.write_text(
                            body_text,
                            encoding="utf-8"
                        )

                except Exception:
                    pass

                # ------------------------------------------------
                # Extract rendered page
                # ------------------------------------------------

                extracted = extract_from_text(
                    body_text
                )

                # ------------------------------------------------
                # Capture API responses
                # ------------------------------------------------

                raw_api = []

                for response in captured_responses:

                    try:

                        response_url = response.url

                        response_text = response.text()

                        raw_api.append({
                            "url": response_url,
                            "status": response.status,
                            "body": response_text
                        })

                    except Exception:
                        pass

                if use_cache:
                    try:
                        with open(RAW_DIR / f"{order_id}_{cart_id}.json", encoding="utf-8") as cf:
                            raw_api = json.load(cf)
                    except Exception:
                        raw_api = []

                # ------------------------------------------------
                # Save raw API responses
                # ------------------------------------------------

                json_file = (
                    RAW_DIR /
                    f"{order_id}_{cart_id}.json"
                )

                try:

                    if not good_page and json_file.exists():
                        raise FileExistsError("keep previous good raw response")

                    with open(
                        json_file,
                        "w",
                        encoding="utf-8"
                    ) as f:

                        json.dump(
                            raw_api,
                            f,
                            indent=2,
                            ensure_ascii=False
                        )

                except Exception:
                    pass

                # ------------------------------------------------
                # Print captured APIs
                # ------------------------------------------------

                print()

                print(
                    f"📡 Captured {len(raw_api)} API responses"
                )

                for api in raw_api:

                    print(
                        "   →",
                        api["status"],
                        api["url"]
                    )

                # ------------------------------------------------
                # If rendered page gave nothing, inspect API
                # ------------------------------------------------

                if not extracted["Bill Total"]:

                    print(
                        "⚠️ Rendered text extraction incomplete."
                    )

                # ------------------------------------------------
                # Final result
                # ------------------------------------------------

                row = {

                    "Order ID":
                        order_id,

                    "Cart ID":
                        cart_id,

                    "URL":
                        url,

                    "Blinkit Order":
                        extracted["Blinkit Order"],

                    "Placed":
                        extracted["Placed"],

                    "Payment":
                        extracted["Payment"],

                    "MRP":
                        extracted["MRP"],

                    "Product Discount":
                        extracted["Product Discount"],

                    "Item Total":
                        extracted["Item Total"],

                    "Delivery Charges":
                        extracted["Delivery Charges"],

                    "Bill Total":
                        extracted["Bill Total"],

                    "Items":
                        extracted["Items"],

                    "API Responses":
                        len(raw_api)

                }

                placed_date = placed_to_date(row["Placed"])
                if not placed_date:
                    # The rendered page sometimes omits "Order placed"; the API JSON has "placed on Mon, 12 Oct'26".
                    for api in raw_api:
                        pm = re.search(
                            r"placed (on [A-Za-z]{3}, \d{1,2} [A-Za-z]{3}'\d{2}[^\"\\]{0,12}|today[^\"\\]{0,12}|yesterday[^\"\\]{0,12})",
                            api.get("body") or "",
                        )
                        if pm:
                            row["Placed"] = "placed " + pm.group(1)
                            placed_date = placed_to_date(row["Placed"])
                            if placed_date:
                                break
                if not placed_date:
                    raise ValueError(f"Could not determine date for order {order_id}")

                amount_ok = bool(re.search(r"\d", (row["Bill Total"] or row["Item Total"] or row["MRP"] or "")))
                if amount_ok:
                    progress["orders"][order_id] = {
                        "status": "done",
                        "row": {**row, "Placed": placed_date.isoformat()},
                    }
                    save_progress(progress)

                if placed_date and RANGE_TO and placed_date > RANGE_TO:
                    print(f"⏭️  Skipped (after {RANGE_TO}): {placed_date}")
                    continue

                if placed_date and RANGE_FROM and placed_date < RANGE_FROM:
                    older_streak += 1
                    print(f"⏭️  Skipped (before {RANGE_FROM}): {placed_date}")
                    # Orders are newest-first: stop after 3 consecutive older ones
                    if older_streak >= 3:
                        print("🛑 Reached orders older than the selected range.")
                        break
                    continue

                amount = row["Bill Total"] or row["Item Total"] or row["MRP"]
                if not re.search(r"\d", amount or ""):
                    raise ValueError(f"Could not determine amount for order {order_id}")
                older_streak = 0
                row["Placed"] = placed_date.isoformat()
                all_results.append(row)

                print()

                print(
                    "✅ Extracted"
                )

                print(
                    f"Blinkit Order : {row['Blinkit Order']}"
                )

                print(
                    f"Placed        : {row['Placed']}"
                )

                print(
                    f"Payment       : {row['Payment']}"
                )

                print(
                    f"MRP           : {row['MRP']}"
                )

                print(
                    f"Discount      : {row['Product Discount']}"
                )

                print(
                    f"Item Total    : {row['Item Total']}"
                )

                print(
                    f"Delivery      : {row['Delivery Charges']}"
                )

                print(
                    f"Bill Total    : {row['Bill Total']}"
                )

                print(
                    f"Items         : {row['Items']}"
                )

                # ------------------------------------------------
                # Remove handler
                # ------------------------------------------------

                try:

                    page.remove_listener(
                        "response",
                        response_handler
                    )

                except Exception:
                    pass

                # Small delay
                time.sleep(1)

            except Exception as err:
                msg = f"{type(err).__name__}: {err}".splitlines()[0][:200]
                print(f"❌ Order {order_id} failed: {msg}")
                failed_ids[order_id] = msg
                progress["orders"][order_id] = {"status": "failed", "error": msg}
                save_progress(progress)
                try:
                    page.remove_listener("response", response_handler)
                except Exception:
                    pass
                time.sleep(2)
                continue

        if failed_ids:
            first = next(iter(failed_ids.values()))
            print(f"\n❌ {len(failed_ids)} order(s) failed: {', '.join(failed_ids)}")
            raise SystemExit(
                f"{len(failed_ids)} order(s) failed ({', '.join(failed_ids)}); "
                f"{len(all_results)} others are saved. Run the sync again to retry only the failed ones. "
                f"First error: {first}"
            )

        # ====================================================
        # SAVE CSV
        # ====================================================

        print()
        print("=" * 70)

        print(
            "💾 Saving results..."
        )

        fields = [

            "Order ID",
            "Cart ID",
            "URL",
            "Blinkit Order",
            "Placed",
            "Payment",
            "MRP",
            "Product Discount",
            "Item Total",
            "Delivery Charges",
            "Bill Total",
            "Items",
            "API Responses"

        ]

        import shutil
        OUTPUT_CSV_PREV = str(OUTPUT_CSV) + ".prev"
        if not os.environ.get("SYNC_OUTPUT") and os.path.exists(OUTPUT_CSV):
            shutil.copyfile(OUTPUT_CSV, OUTPUT_CSV_PREV)

        with open(
            OUTPUT_CSV,
            "w",
            encoding="utf-8",
            newline=""
        ) as f:

            writer = csv.DictWriter(
                f,
                fieldnames=fields
            )

            writer.writeheader()

            # Merge with previously saved orders so a ranged sync never
            # wipes older history: new rows replace rows with the same Order ID.
            merged = {}
            if not os.environ.get("SYNC_OUTPUT") and os.path.exists(OUTPUT_CSV_PREV):
                try:
                    with open(OUTPUT_CSV_PREV, "r", encoding="utf-8", newline="") as prev_f:
                        for prev_row in csv.DictReader(prev_f):
                            merged[prev_row.get("Order ID", "")] = {k: prev_row.get(k, "") for k in fields}
                except Exception as merge_err:
                    print("⚠️ Could not read previous CSV:", merge_err)
            for new_row in all_results:
                merged[str(new_row["Order ID"])] = new_row

            writer.writerows(
                list(merged.values())
            )

        print()

        print(
            "🎉 DONE"
        )

        print(
            f"📊 Orders processed: {len(all_results)}"
        )

        print(
            f"📄 CSV: {OUTPUT_CSV}"
        )

        print(
            f"📁 Raw responses: {RAW_DIR}/"
        )

        print()

        print(
            "You can close the browser."
        )


if __name__ == "__main__":

    main()
