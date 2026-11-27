from playwright.sync_api import sync_playwright
import csv
import re
import time
import os
import json
from datetime import date, datetime, timedelta


ORDERS_URL = "https://blinkit.com/account/orders"

# Optional date range (YYYY-MM-DD) passed by the web app via env vars.
MONTHS = {m: i + 1 for i, m in enumerate(
    ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"])}
DATE_RE = re.compile(r"(\d{1,2})\s+([A-Za-z]{3})[a-z]*'?\s*(\d{2,4})")


def _env_date(name):
    v = os.environ.get(name, "").strip()
    try:
        return datetime.strptime(v, "%Y-%m-%d").date() if v else None
    except ValueError:
        return None


RANGE_FROM = _env_date("BLINKIT_FROM")
RANGE_TO = _env_date("BLINKIT_TO")


def find_date_in(obj):
    """Search every string inside an order object for a date like "01 Sep'26"."""
    if isinstance(obj, str):
        m = DATE_RE.search(obj)
        if m and m.group(2).lower() in MONTHS:
            y = int(m.group(3))
            y = 2000 + y if y < 100 else y
            try:
                return date(y, MONTHS[m.group(2).lower()], int(m.group(1)))
            except ValueError:
                return None
        low = obj.lower()
        if "yesterday" in low:
            return date.today() - timedelta(days=1)
        if "today" in low:
            return date.today()
        return None
    if isinstance(obj, dict):
        for v in obj.values():
            d = find_date_in(v)
            if d:
                return d
    elif isinstance(obj, list):
        for v in obj:
            d = find_date_in(v)
            if d:
                return d
    return None


def main():

    orders = {}
    response_errors = []

    print("🚀 Blinkit Order Extractor")
    print("=" * 50)

    with sync_playwright() as p:

        # --------------------------------------------------
        # Persistent browser profile
        # --------------------------------------------------

        browser = p.chromium.connect_over_cdp(
            "http://127.0.0.1:9222"
        )

        context = browser.contexts[0]

        page = (
            context.pages[0]
            if context.pages
            else context.new_page()
        )

        page = context.pages[0] if context.pages else context.new_page()

        # --------------------------------------------------
        # Capture order_history responses
        # --------------------------------------------------

        def handle_response(response):

            try:

                url = response.url

                if "/v1/layout/order_history" not in url:
                    return

                print(
                    f"\n📡 order_history → "
                    f"{response.status}"
                )

                if response.status != 200:
                    response_errors.append(f"Order history returned HTTP {response.status}")
                    return

                data = response.json()
                response_errors.clear()  # a retried page succeeded

                # Keep one sample so the response shape can be inspected
                try:
                    os.makedirs("blinkit_raw_responses", exist_ok=True)
                    sample = os.path.join("blinkit_raw_responses", "_order_history_sample.json")
                    if not os.path.exists(sample):
                        with open(sample, "w", encoding="utf-8") as sf:
                            json.dump(data, sf, ensure_ascii=False)
                except Exception:
                    pass

                # ------------------------------------------
                # Locate order objects recursively
                # ------------------------------------------

                def scan(obj):

                    if isinstance(obj, dict):

                        # identity.id:
                        # order_2507682347_3721338414

                        identity = obj.get("identity")

                        if isinstance(identity, dict):

                            identity_id = identity.get("id")

                            if isinstance(identity_id, str):

                                match = re.search(
                                    r"order_(\d+)_(\d+)",
                                    identity_id
                                )

                                if match:

                                    order_id = match.group(1)
                                    cart_id = match.group(2)

                                    key = (
                                        order_id,
                                        cart_id
                                    )

                                    orders[key] = {
                                        "Order ID": order_id,
                                        "Cart ID": cart_id,
                                        "date": find_date_in(obj)
                                    }

                                    print(
                                        f"   ✅ {order_id} / {cart_id}"
                                    )

                        for value in obj.values():
                            scan(value)

                    elif isinstance(obj, list):

                        for item in obj:
                            scan(item)

                scan(data)

                print(
                    f"📦 Total unique orders: "
                    f"{len(orders)}"
                )

            except Exception as e:

                response_errors.append(str(e))
                print(
                    "⚠️ Could not process response:",
                    e
                )

        page.on(
            "response",
            handle_response
        )

        # --------------------------------------------------
        # Open Blinkit
        # --------------------------------------------------

        print("\n🌐 Opening Blinkit...")

        page.goto(
            ORDERS_URL,
            wait_until="domcontentloaded"
        )

        time.sleep(5)

        # --------------------------------------------------
        # Login check
        # --------------------------------------------------

        print("\n📌 Current URL:")
        print(page.url)

        # Non-interactive: wait (up to 3 min) for order_history data.
        # If Blinkit asks for login, complete it in the Chrome window.
        print("\n⏳ Waiting for orders (log in to Blinkit in the Chrome window if asked)...")

        waited = 0
        while len(orders) == 0 and waited < 180:
            page.mouse.wheel(0, 800)
            time.sleep(3)
            waited += 3

        if len(orders) == 0:
            print("❌ No orders detected. Login probably not completed.")
            raise SystemExit(1)

        # --------------------------------------------------
        # Scroll through all orders
        # --------------------------------------------------

        print("\n🔄 Loading order history...")
        print("================================")

        last_count = 0
        unchanged_rounds = 0

        for round_no in range(100):

            print(
                f"\n⬇️ Scroll {round_no + 1}"
            )

            page.mouse.wheel(
                0,
                2500
            )

            time.sleep(2)

            current_count = len(orders)

            print(
                f"Orders captured: "
                f"{current_count}"
            )

            if current_count == last_count:

                unchanged_rounds += 1

            else:

                unchanged_rounds = 0

            last_count = current_count

            # Stop after several scrolls with
            # no new order_history data

            if RANGE_FROM:
                older = sum(
                    1 for o in orders.values()
                    if o.get("date") and o["date"] < RANGE_FROM
                )
                if older >= 3:
                    print(
                        f"\n🛑 Reached orders older than {RANGE_FROM}."
                    )
                    break

            if response_errors and unchanged_rounds >= 2 and unchanged_rounds < 12:
                # Transient server error (e.g. HTTP 502): nudge the page to request the next batch again.
                print("\n⚠️ Order history request failed, retrying:", response_errors[-1])
                page.mouse.wheel(0, -1500)
                time.sleep(3)
                page.mouse.wheel(0, 3000)
                time.sleep(3)
                continue

            if unchanged_rounds >= 5:

                print(
                    "\n🛑 No new orders detected."
                )

                break
        else:
            raise RuntimeError("Order history did not finish loading within the scroll limit.")

        if response_errors:
            raise RuntimeError("Could not reliably load order history: " + "; ".join(response_errors))

        # --------------------------------------------------
        # Create final records
        # --------------------------------------------------

        final_orders = []

        def in_range(o):
            d = o.get("date")
            if d is None:
                return True  # date unknown: keep, details.py filters it
            if RANGE_FROM and d < RANGE_FROM:
                return False
            if RANGE_TO and d > RANGE_TO:
                return False
            return True

        selected = [o for o in orders.values() if in_range(o)]
        print(
            f"\n🗓️ In selected range: {len(selected)} of {len(orders)} loaded"
        )

        for index, item in enumerate(
            selected,
            start=1
        ):

            order_id = item["Order ID"]
            cart_id = item["Cart ID"]

            final_orders.append({

                "No": index,

                "Order ID":
                    order_id,

                "Cart ID":
                    cart_id,

                "Track URL":
                    f"https://blinkit.com/account/orders/"
                    f"track/{order_id}/{cart_id}",

                "Summary URL":
                    f"https://blinkit.com/account/orders/"
                    f"{order_id}/{cart_id}"

            })

        # --------------------------------------------------
        # Display
        # --------------------------------------------------

        print("\n")
        print("=" * 70)

        print(
            f"🎉 TOTAL ORDERS FOUND: "
            f"{len(final_orders)}"
        )

        print("=" * 70)

        for row in final_orders:

            print(
                row["Order ID"],
                "|",
                row["Cart ID"]
            )

        # --------------------------------------------------
        # Save CSV
        # --------------------------------------------------

        filename = "blinkit_orders.csv"

        with open(
            filename,
            "w",
            newline="",
            encoding="utf-8"
        ) as file:

            writer = csv.DictWriter(
                file,
                fieldnames=[
                    "No",
                    "Order ID",
                    "Cart ID",
                    "Track URL",
                    "Summary URL"
                ]
            )

            writer.writeheader()
            writer.writerows(final_orders)

        print("\n📥 CSV created:")
        print(filename)

        print(
            "\nBrowser profile saved in:"
        )

        print(
            "./blinkit_browser"
        )

        # Keep Chrome open: details.py reuses the same session.
        print("\n✅ Order list saved. Leaving Chrome open for details.py.")


if __name__ == "__main__":
    main()


