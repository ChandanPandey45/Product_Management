"""Amazon Business order extractor (CDP, same Chrome window as the Blinkit sync).

Env (set by the web app):
  AMAZON_BASE   default https://www.amazon.in
  SYNC_FROM     YYYY-MM-DD (optional)
  SYNC_TO       YYYY-MM-DD (optional)

Output: amazon_orders.csv (or SYNC_OUTPUT when called by the web app).
Log in to Amazon once in the automation Chrome window; the login is remembered.
"""
import csv
import os
import re
import sys
import time
from datetime import date, datetime

from playwright.sync_api import sync_playwright

BASE = os.environ.get("AMAZON_BASE", "https://www.amazon.in").rstrip("/")
CDP_URL = "http://127.0.0.1:9222"
OUT_CSV = os.environ.get("SYNC_OUTPUT", "amazon_orders.csv")
FIELDS = ["Order ID", "Date", "Total", "Items", "Status", "URL"]
LOGIN_WAIT_SECONDS = 180

MONTHS = {m: i + 1 for i, m in enumerate(
    ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"])}


def env_date(name):
    v = os.environ.get(name, "").strip()
    try:
        return datetime.strptime(v, "%Y-%m-%d").date() if v else None
    except ValueError:
        return None


RANGE_FROM = env_date("SYNC_FROM")
RANGE_TO = env_date("SYNC_TO")


def parse_date(text):
    """'20 November 2026' or 'November 20, 2026' -> date, else None."""
    t = (text or "").strip()
    m = re.search(r"(\d{1,2})\s+([A-Za-z]{3})[a-z]*\.?,?\s+(\d{4})", t)
    if m and m.group(2).lower() in MONTHS:
        return date(int(m.group(3)), MONTHS[m.group(2).lower()], int(m.group(1)))
    m = re.search(r"([A-Za-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})", t)
    if m and m.group(1).lower() in MONTHS:
        return date(int(m.group(3)), MONTHS[m.group(1).lower()], int(m.group(2)))
    return None


def parse_amount(text):
    m = re.search(r"([\d,]+(?:\.\d+)?)", (text or "").replace("₹", " "))
    return float(m.group(1).replace(",", "")) if m else 0.0


# Runs in the page. Text-based on purpose: Amazon changes class names often.
EXTRACT_JS = r"""
() => {
  // #orderCard is the Amazon Business layout; it also has empty placeholder cards.
  const sels = ['.order-card', '.js-order-card', '.a-box-group.order', '[data-test-id="order-card"]', '#orderCard'];
  let cards = [];
  for (const s of sels) {
    cards = [...document.querySelectorAll(s)].filter(c => (c.innerText || '').trim());
    if (cards.length) break;
  }
  return cards.map(card => {
    const text = card.innerText || '';
    const idMatch = text.match(/(?:\d{3}|D\d{2})-\d{7}-\d{7}/);  // D.. = digital orders
    const titles = [...card.querySelectorAll(
      '.yohtmlc-product-title, a[href*="/dp/"], a[href*="/gp/product/"]'
    )].map(a => (a.innerText || '').trim()).filter(t => t && t.length > 3);
    const link = card.querySelector('a[href*="order-details"], a[href*="orderID"]');
    // In order of preference: a bare .a-text-bold is often the buyer's name.
    const status = ['.delivery-box__primary-text, .yohtmlc-shipment-status-primaryText',
      '.a-color-base.a-text-bold', '.a-text-bold'].map(s => card.querySelector(s)).find(Boolean);
    return {
      text: text.slice(0, 1500),
      orderId: idMatch ? idMatch[0] : '',
      titles: [...new Set(titles)],
      url: link ? link.href : '',
      status: status ? (status.innerText || '').trim() : ''
    };
  });
}
"""


NO_ORDERS = r"(no orders|haven.t placed any orders|\b0 orders)"
PAGE_IDS_JS = f"() => ({EXTRACT_JS})().map(c => c.orderId).filter(Boolean).join()"


def wait_for_orders(page, previous=""):
    """Wait until order cards (other than the previous page's) are shown. Returns their IDs, or ''."""
    for _ in range(20):
        ids = page.evaluate(PAGE_IDS_JS)
        if ids and ids != previous:
            return ids
        if not previous and (needs_login(page) or re.search(NO_ORDERS, page.locator("body").inner_text().lower())):
            break
        time.sleep(1)
    return ""


def needs_login(page):
    url = page.url.lower()
    if "/ap/signin" in url or "/ap/cvf" in url or "captcha" in url:
        return True
    try:
        return page.locator("input#ap_email, input#ap_password").count() > 0
    except Exception:
        return False


def wait_for_login(page, target):
    print("\n🔐 Amazon needs you to log in (or solve a captcha) in the Chrome window.")
    print(f"   Waiting up to {LOGIN_WAIT_SECONDS}s...")
    waited = 0
    while waited < LOGIN_WAIT_SECONDS:
        time.sleep(3)
        waited += 3
        if not needs_login(page):
            page.goto(target, wait_until="domcontentloaded")
            time.sleep(2)
            if not needs_login(page):
                print("✅ Logged in.")
                return True
    print("❌ Login not completed in time.")
    return False


def load_existing():
    rows = {}
    if os.path.exists(OUT_CSV):
        with open(OUT_CSV, newline="", encoding="utf-8") as f:
            for r in csv.DictReader(f):
                rows[r.get("Order ID", "")] = {k: r.get(k, "") for k in FIELDS}
    return rows


def main():
    print("🚀 Amazon Business Order Extractor")
    print("=" * 50)
    print(f"Site: {BASE} | Range: {RANGE_FROM or 'any'} -> {RANGE_TO or 'any'}")

    found = {}
    seen = set()
    today = date.today()
    first_year = RANGE_FROM.year if RANGE_FROM else None
    last_year = min(RANGE_TO.year, today.year) if RANGE_TO else today.year
    stop = False

    with sync_playwright() as p:
        browser = p.chromium.connect_over_cdp(CDP_URL)
        context = browser.contexts[0]
        page = context.new_page()  # own tab, leaves the Blinkit tab alone

        try:
            if first_year is None:
                target = f"{BASE}/your-orders/orders"
                response = page.goto(target, wait_until="domcontentloaded")
                if response and not response.ok:
                    raise RuntimeError(f"Amazon order page returned HTTP {response.status}")
                if needs_login(page) and not wait_for_login(page, target):
                    sys.exit(1)
                options = page.locator("select option").evaluate_all(
                    "(options) => options.map(o => o.value)"
                )
                years = [int(m.group(1)) for value in options
                         if (m := re.search(r"year-(\d{4})", value))]
                if not years:
                    text = page.locator("body").inner_text().lower()
                    if not re.search(NO_ORDERS, text):
                        raise RuntimeError("Cannot determine all available Amazon order years.")
                    years = [today.year]
                first_year = min(years)
            for year in range(last_year, first_year - 1, -1):
                start = 0
                clicked = False  # True when the next page was opened by clicking "Next"
                while not stop:
                    url = f"{BASE}/your-orders/orders?timeFilter=year-{year}&startIndex={start}"
                    print(f"\n📄 {year} · offset {start}")
                    if not clicked:
                        response = page.goto(url, wait_until="domcontentloaded")
                        if response and not response.ok:
                            raise RuntimeError(f"Amazon order page returned HTTP {response.status}")
                        time.sleep(2)

                        if needs_login(page) and not wait_for_login(page, url):
                            print("Stopping: not logged in.")
                            sys.exit(1)
                        wait_for_orders(page)

                    cards = page.evaluate(EXTRACT_JS)
                    if not cards:
                        if start == 0:
                            text = page.locator("body").inner_text().lower()
                            if not re.search(NO_ORDERS, text):
                                raise RuntimeError(f"Cannot verify whether Amazon has orders for {year}; page layout may have changed.")
                        print("   (no order cards on this page)")
                        break

                    ids = {c["orderId"] for c in cards}
                    if ids <= seen:
                        raise RuntimeError(f"Amazon showed the same {year} orders again; page layout may have changed.")
                    seen |= ids

                    older_in_page = 0
                    for c in cards:
                        if not c["orderId"]:
                            raise ValueError("An Amazon order card is missing its order ID")
                        d = None
                        m = re.search(r"ORDER PLACED\s*\n?\s*(.+)", c["text"], re.I)
                        if m:
                            d = parse_date(m.group(1))
                        d = d or parse_date(c["text"])
                        if not d:
                            raise ValueError(f"Could not determine date for order {c['orderId']}")
                        tm = re.search(r"TOTAL\s*\n?\s*(.+)", c["text"], re.I)
                        total = parse_amount(tm.group(1)) if tm else 0.0

                        if d and RANGE_TO and d > RANGE_TO:
                            continue
                        if d and RANGE_FROM and d < RANGE_FROM:
                            older_in_page += 1
                            continue
                        # Returned orders show ₹0.00; cancelled ones may show no total at all.
                        shows_zero = total == 0 and tm and re.search(r"\d", tm.group(1))
                        if shows_zero or (total <= 0 and re.search(r"cancelled", c["text"], re.I)):
                            print(f"   ⏭️ {c['orderId']}  cancelled or returned, nothing charged")
                            continue
                        if total <= 0:
                            raise ValueError(f"Could not determine a positive total for order {c['orderId']}")

                        found[c["orderId"]] = {
                            "Order ID": c["orderId"],
                            "Date": d.isoformat() if d else "",
                            "Total": f"{total:.2f}",
                            "Items": " | ".join(c["titles"]) or "Amazon order",
                            "Status": c["status"],
                            "URL": c["url"],
                        }
                        print(f"   ✅ {c['orderId']}  {d}  ₹{total:,.2f}")

                    if RANGE_FROM and older_in_page >= len(cards):
                        print("🛑 Reached orders older than the selected range.")
                        stop = True
                        break
                    start += 10
                    time.sleep(1)

                    # Amazon Business pages with "#pagination/N" links and ignores startIndex.
                    clicked = page.locator('.a-pagination a[href^="#pagination/"]').count() > 0
                    if clicked:
                        next_link = page.locator(".a-pagination li.a-last:not(.a-disabled) a")
                        if next_link.count() == 0:
                            break  # that was the last page
                        previous = page.evaluate(PAGE_IDS_JS)
                        next_link.first.click()
                        if not wait_for_orders(page, previous):
                            raise RuntimeError(f"Amazon did not load the next page of {year} orders.")
                if stop:
                    break
        finally:
            try:
                page.close()
            except Exception:
                pass

    merged = {} if os.environ.get("SYNC_OUTPUT") else load_existing()
    merged.update(found)
    with open(OUT_CSV, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS)
        w.writeheader()
        w.writerows(merged.values())

    print(f"\n🎉 Extracted {len(found)} orders this run; {len(merged)} saved in {OUT_CSV}")
    if not found:
        print("⚠️ No orders were extracted. Amazon's page layout may have changed.")


if __name__ == "__main__":
    main()
