# # # # import pandas as pd
# # # # import matplotlib.pyplot as plt
# # # # from pathlib import Path
# # # # from datetime import datetime, timedelta
# # # # import sys
# # # # import re


# # # # CSV_FILE = "blinkit_order_details.csv"


# # # # # ============================================================
# # # # # DATE PARSER
# # # # # ============================================================

# # # # def parse_blinkit_date(value, reference_date=None):

# # # #     if pd.isna(value):
# # # #         return pd.NaT

# # # #     value = str(value).strip()

# # # #     if not value:
# # # #         return pd.NaT

# # # #     if reference_date is None:
# # # #         reference_date = datetime.now()

# # # #     # --------------------------------------------------------
# # # #     # placed today, 9:41 AM
# # # #     # --------------------------------------------------------

# # # #     match = re.search(
# # # #         r"placed\s+today,\s*(.+)",
# # # #         value,
# # # #         re.IGNORECASE
# # # #     )

# # # #     if match:

# # # #         time_text = match.group(1).strip()

# # # #         try:
# # # #             parsed_time = datetime.strptime(
# # # #                 time_text,
# # # #                 "%I:%M %p"
# # # #             ).time()

# # # #             return datetime.combine(
# # # #                 reference_date.date(),
# # # #                 parsed_time
# # # #             )

# # # #         except ValueError:
# # # #             pass

# # # #     # --------------------------------------------------------
# # # #     # placed yesterday, 9:41 AM
# # # #     # --------------------------------------------------------

# # # #     match = re.search(
# # # #         r"placed\s+yesterday,\s*(.+)",
# # # #         value,
# # # #         re.IGNORECASE
# # # #     )

# # # #     if match:

# # # #         time_text = match.group(1).strip()

# # # #         try:

# # # #             parsed_time = datetime.strptime(
# # # #                 time_text,
# # # #                 "%I:%M %p"
# # # #             ).time()

# # # #             date_value = (
# # # #                 reference_date - timedelta(days=1)
# # # #             ).date()

# # # #             return datetime.combine(
# # # #                 date_value,
# # # #                 parsed_time
# # # #             )

# # # #         except ValueError:
# # # #             pass

# # # #     # --------------------------------------------------------
# # # #     # placed on Mon, 17 Aug'26, 3:04 PM
# # # #     # --------------------------------------------------------

# # # #     match = re.search(
# # # #         r"placed\s+on\s+[^,]+,\s*(\d{1,2}\s+[A-Za-z]{3}'\d{2}),\s*(.+)",
# # # #         value,
# # # #         re.IGNORECASE
# # # #     )

# # # #     if match:

# # # #         date_text = match.group(1).strip()
# # # #         time_text = match.group(2).strip()

# # # #         try:

# # # #             date_value = datetime.strptime(
# # # #                 date_text,
# # # #                 "%d %b'%y"
# # # #             ).date()

# # # #             parsed_time = datetime.strptime(
# # # #                 time_text,
# # # #                 "%I:%M %p"
# # # #             ).time()

# # # #             return datetime.combine(
# # # #                 date_value,
# # # #                 parsed_time
# # # #             )

# # # #         except ValueError:
# # # #             pass

# # # #     # --------------------------------------------------------
# # # #     # Fallback
# # # #     # --------------------------------------------------------

# # # #     try:

# # # #         parsed = pd.to_datetime(
# # # #             value,
# # # #             errors="coerce"
# # # #         )

# # # #         return parsed

# # # #     except Exception:

# # # #         return pd.NaT


# # # # # ============================================================
# # # # # RUPEE / MONEY PARSER
# # # # # ============================================================

# # # # def money_to_float(value):

# # # #     if pd.isna(value):
# # # #         return 0.0

# # # #     value = str(value).strip()

# # # #     if not value:
# # # #         return 0.0

# # # #     value = (
# # # #         value
# # # #         .replace("₹", "")
# # # #         .replace(",", "")
# # # #         .replace("FREE", "0")
# # # #         .strip()
# # # #     )

# # # #     negative = False

# # # #     if value.startswith("-"):

# # # #         negative = True
# # # #         value = value[1:]

# # # #     try:

# # # #         number = float(value)

# # # #         if negative:
# # # #             number *= -1

# # # #         return number

# # # #     except ValueError:

# # # #         return 0.0


# # # # # ============================================================
# # # # # LOAD DATA
# # # # # ============================================================

# # # # def load_data(csv_file):

# # # #     print(f"\n📂 Reading: {csv_file}")

# # # #     df = pd.read_csv(
# # # #         csv_file,
# # # #         dtype=str
# # # #     )

# # # #     print(f"📦 Rows loaded: {len(df)}")

# # # #     required_columns = [
# # # #         "Placed",
# # # #         "Bill Total",
# # # #         "MRP",
# # # #         "Product Discount",
# # # #         "Items"
# # # #     ]

# # # #     missing = [
# # # #         column
# # # #         for column in required_columns
# # # #         if column not in df.columns
# # # #     ]

# # # #     if missing:

# # # #         raise ValueError(
# # # #             f"Missing columns: {missing}"
# # # #         )

# # # #     # --------------------------------------------------------
# # # #     # Parse Blinkit dates
# # # #     # --------------------------------------------------------

# # # #     print("\n📅 Parsing Blinkit dates...")

# # # #     reference_date = datetime.now()

# # # #     df["Placed Date"] = df["Placed"].apply(
# # # #         lambda x: parse_blinkit_date(
# # # #             x,
# # # #             reference_date
# # # #         )
# # # #     )

# # # #     valid_dates = df["Placed Date"].notna().sum()

# # # #     print(
# # # #         f"✅ Successfully parsed {valid_dates}/{len(df)} dates"
# # # #     )

# # # #     # --------------------------------------------------------
# # # #     # Money columns
# # # #     # --------------------------------------------------------

# # # #     money_columns = [
# # # #         "MRP",
# # # #         "Product Discount",
# # # #         "Item Total",
# # # #         "Delivery Charges",
# # # #         "Bill Total"
# # # #     ]

# # # #     for column in money_columns:

# # # #         if column in df.columns:

# # # #             df[column] = df[column].apply(
# # # #                 money_to_float
# # # #             )

# # # #     return df


# # # # # ============================================================
# # # # # FILTER DATE RANGE
# # # # # ============================================================

# # # # def filter_dates(df, start_date, end_date):

# # # #     start = pd.to_datetime(
# # # #         start_date
# # # #     ).normalize()

# # # #     end = (
# # # #         pd.to_datetime(end_date)
# # # #         .normalize()
# # # #         + pd.Timedelta(days=1)
# # # #         - pd.Timedelta(seconds=1)
# # # #     )

# # # #     filtered = df[
# # # #         (df["Placed Date"] >= start)
# # # #         &
# # # #         (df["Placed Date"] <= end)
# # # #     ].copy()

# # # #     return filtered


# # # # # ============================================================
# # # # # PRINT SUMMARY
# # # # # ============================================================

# # # # def print_summary(df, start_date, end_date):

# # # #     print("\n")
# # # #     print("=" * 70)
# # # #     print("📊 BLINKIT ORDER SUMMARY")
# # # #     print("=" * 70)

# # # #     print(
# # # #         f"Date range : {start_date} → {end_date}"
# # # #     )

# # # #     print(
# # # #         f"Orders     : {len(df)}"
# # # #     )

# # # #     if len(df) == 0:

# # # #         print("=" * 70)

# # # #         return

# # # #     total_mrp = df["MRP"].sum()

# # # #     total_discount = df[
# # # #         "Product Discount"
# # # #     ].sum()

# # # #     total_bill = df[
# # # #         "Bill Total"
# # # #     ].sum()

# # # #     print(
# # # #         f"Total MRP  : ₹{total_mrp:,.2f}"
# # # #     )

# # # #     print(
# # # #         f"Discount   : ₹{abs(total_discount):,.2f}"
# # # #     )

# # # #     print(
# # # #         f"Bill Total : ₹{total_bill:,.2f}"
# # # #     )

# # # #     print(
# # # #         f"Avg Order  : ₹{total_bill / len(df):,.2f}"
# # # #     )

# # # #     print("=" * 70)


# # # # # ============================================================
# # # # # DAILY ORDERS
# # # # # ============================================================

# # # # def chart_daily_orders(df, output_dir):

# # # #     daily = (
# # # #         df
# # # #         .assign(
# # # #             Date=df["Placed Date"].dt.date
# # # #         )
# # # #         .groupby("Date")
# # # #         .size()
# # # #     )

# # # #     plt.figure(figsize=(12, 6))

# # # #     daily.plot(
# # # #         kind="bar"
# # # #     )

# # # #     plt.title(
# # # #         "Blinkit Orders Per Day"
# # # #     )

# # # #     plt.xlabel(
# # # #         "Date"
# # # #     )

# # # #     plt.ylabel(
# # # #         "Number of Orders"
# # # #     )

# # # #     plt.xticks(
# # # #         rotation=45,
# # # #         ha="right"
# # # #     )

# # # #     plt.tight_layout()

# # # #     path = output_dir / "daily_order_count.png"

# # # #     plt.savefig(path)

# # # #     plt.close()

# # # #     print(f"📈 {path}")


# # # # # ============================================================
# # # # # DAILY SPENDING
# # # # # ============================================================

# # # # def chart_daily_spending(df, output_dir):

# # # #     daily = (
# # # #         df
# # # #         .assign(
# # # #             Date=df["Placed Date"].dt.date
# # # #         )
# # # #         .groupby("Date")["Bill Total"]
# # # #         .sum()
# # # #     )

# # # #     plt.figure(figsize=(12, 6))

# # # #     daily.plot(
# # # #         kind="bar"
# # # #     )

# # # #     plt.title(
# # # #         "Blinkit Daily Spending"
# # # #     )

# # # #     plt.xlabel(
# # # #         "Date"
# # # #     )

# # # #     plt.ylabel(
# # # #         "Bill Total (₹)"
# # # #     )

# # # #     plt.xticks(
# # # #         rotation=45,
# # # #         ha="right"
# # # #     )

# # # #     plt.tight_layout()

# # # #     path = output_dir / "daily_spending.png"

# # # #     plt.savefig(path)

# # # #     plt.close()

# # # #     print(f"📈 {path}")


# # # # # ============================================================
# # # # # MRP VS BILL
# # # # # ============================================================

# # # # def chart_mrp_vs_bill(df, output_dir):

# # # #     data = df[
# # # #         [
# # # #             "MRP",
# # # #             "Bill Total"
# # # #         ]
# # # #     ].sum()

# # # #     plt.figure(figsize=(8, 6))

# # # #     data.plot(
# # # #         kind="bar"
# # # #     )

# # # #     plt.title(
# # # #         "MRP vs Bill Total"
# # # #     )

# # # #     plt.ylabel(
# # # #         "Amount (₹)"
# # # #     )

# # # #     plt.xticks(
# # # #         rotation=0
# # # #     )

# # # #     plt.tight_layout()

# # # #     path = output_dir / "mrp_vs_bill_total.png"

# # # #     plt.savefig(path)

# # # #     plt.close()

# # # #     print(f"📈 {path}")


# # # # # ============================================================
# # # # # PAYMENT METHODS
# # # # # ============================================================

# # # # def chart_payment_methods(df, output_dir):

# # # #     payment = (
# # # #         df[
# # # #             "Payment"
# # # #         ]
# # # #         .fillna("Unknown")
# # # #         .value_counts()
# # # #     )

# # # #     plt.figure(figsize=(10, 6))

# # # #     payment.plot(
# # # #         kind="bar"
# # # #     )

# # # #     plt.title(
# # # #         "Payment Methods"
# # # #     )

# # # #     plt.xlabel(
# # # #         "Payment Method"
# # # #     )

# # # #     plt.ylabel(
# # # #         "Orders"
# # # #     )

# # # #     plt.xticks(
# # # #         rotation=45,
# # # #         ha="right"
# # # #     )

# # # #     plt.tight_layout()

# # # #     path = output_dir / "payment_methods.png"

# # # #     plt.savefig(path)

# # # #     plt.close()

# # # #     print(f"📈 {path}")


# # # # # ============================================================
# # # # # TOP PRODUCTS
# # # # # ============================================================

# # # # def chart_top_products(df, output_dir):

# # # #     products = {}

# # # #     for items in df["Items"].fillna(""):

# # # #         if not items:
# # # #             continue

# # # #         # Items are separated using |
# # # #         parts = [
# # # #             x.strip()
# # # #             for x in items.split("|")
# # # #             if x.strip()
# # # #         ]

# # # #         for product in parts:

# # # #             # Ignore obvious metadata
# # # #             if product.lower() in [
# # # #                 "free",
# # # #                 "order id"
# # # #             ]:
# # # #                 continue

# # # #             if product.startswith("-₹"):
# # # #                 continue

# # # #             products[product] = (
# # # #                 products.get(product, 0) + 1
# # # #             )

# # # #     if not products:

# # # #         print(
# # # #             "⚠️ No products found."
# # # #         )

# # # #         return

# # # #     product_series = (
# # # #         pd.Series(products)
# # # #         .sort_values(
# # # #             ascending=False
# # # #         )
# # # #         .head(15)
# # # #     )

# # # #     plt.figure(figsize=(12, 8))

# # # #     product_series.sort_values().plot(
# # # #         kind="barh"
# # # #     )

# # # #     plt.title(
# # # #         "Top 15 Products"
# # # #     )

# # # #     plt.xlabel(
# # # #         "Occurrences"
# # # #     )

# # # #     plt.tight_layout()

# # # #     path = output_dir / "top_products.png"

# # # #     plt.savefig(path)

# # # #     plt.close()

# # # #     print(f"📈 {path}")


# # # # # ============================================================
# # # # # MAIN
# # # # # ============================================================

# # # # def main():

# # # #     print(
# # # #         "\n🚀 BLINKIT CHART ANALYZER"
# # # #     )

# # # #     print("=" * 70)

# # # #     if len(sys.argv) < 3:

# # # #         print(
# # # #             "\nUsage:"
# # # #         )

# # # #         print(
# # # #             'python3 chart.py "YYYY-MM-DD" "YYYY-MM-DD"'
# # # #         )

# # # #         sys.exit(1)

# # # #     start_date = sys.argv[1]

# # # #     end_date = sys.argv[2]

# # # #     csv_file = Path(
# # # #         CSV_FILE
# # # #     )

# # # #     if not csv_file.exists():

# # # #         print(
# # # #             f"\n❌ File not found: {csv_file}"
# # # #         )

# # # #         sys.exit(1)

# # # #     # --------------------------------------------------------
# # # #     # Load
# # # #     # --------------------------------------------------------

# # # #     df = load_data(
# # # #         csv_file
# # # #     )

# # # #     # --------------------------------------------------------
# # # #     # Show detected date range
# # # #     # --------------------------------------------------------

# # # #     valid_dates = df[
# # # #         "Placed Date"
# # # #     ].dropna()

# # # #     if len(valid_dates):

# # # #         print(
# # # #             "\n📅 Data date range:"
# # # #         )

# # # #         print(
# # # #             f"   {valid_dates.min()}"
# # # #         )

# # # #         print(
# # # #             f"   → {valid_dates.max()}"
# # # #         )

# # # #     # --------------------------------------------------------
# # # #     # Filter
# # # #     # --------------------------------------------------------

# # # #     filtered = filter_dates(
# # # #         df,
# # # #         start_date,
# # # #         end_date
# # # #     )

# # # #     if filtered.empty:

# # # #         print(
# # # #             f"\n❌ No orders found between "
# # # #             f"{start_date} and {end_date}."
# # # #         )

# # # #         print(
# # # #             "\nCheck the detected data date range above."
# # # #         )

# # # #         sys.exit(0)

# # # #     # --------------------------------------------------------
# # # #     # Output directory
# # # #     # --------------------------------------------------------

# # # #     output_dir = Path(
# # # #         f"chart_{start_date.replace('-', '')}_"
# # # #         f"{end_date.replace('-', '')}"
# # # #     )

# # # #     output_dir.mkdir(
# # # #         exist_ok=True
# # # #     )

# # # #     # --------------------------------------------------------
# # # #     # Summary
# # # #     # --------------------------------------------------------

# # # #     print_summary(
# # # #         filtered,
# # # #         start_date,
# # # #         end_date
# # # #     )

# # # #     # --------------------------------------------------------
# # # #     # Charts
# # # #     # --------------------------------------------------------

# # # #     print(
# # # #         "\n📊 Creating charts..."
# # # #     )

# # # #     chart_daily_orders(
# # # #         filtered,
# # # #         output_dir
# # # #     )

# # # #     chart_daily_spending(
# # # #         filtered,
# # # #         output_dir
# # # #     )

# # # #     chart_mrp_vs_bill(
# # # #         filtered,
# # # #         output_dir
# # # #     )

# # # #     chart_payment_methods(
# # # #         filtered,
# # # #         output_dir
# # # #     )

# # # #     chart_top_products(
# # # #         filtered,
# # # #         output_dir
# # # #     )

# # # #     # --------------------------------------------------------
# # # #     # Save filtered CSV
# # # #     # --------------------------------------------------------

# # # #     filtered_csv = (
# # # #         output_dir /
# # # #         "filtered_orders.csv"
# # # #     )

# # # #     filtered.to_csv(
# # # #         filtered_csv,
# # # #         index=False
# # # #     )

# # # #     print(
# # # #         f"\n📄 Filtered data: {filtered_csv}"
# # # #     )

# # # #     print(
# # # #         "\n" + "=" * 70
# # # #     )

# # # #     print(
# # # #         "✅ ANALYSIS COMPLETE"
# # # #     )

# # # #     print(
# # # #         "=" * 70
# # # #     )


# # # # if __name__ == "__main__":

# # # #     main()


# # # #!/usr/bin/env python3

# # # import argparse
# # # from pathlib import Path
# # # import pandas as pd
# # # import matplotlib.pyplot as plt


# # # CSV_FILE = Path(__file__).with_name("blinkit_order_details.csv")


# # # def money_to_float(series):
# # #     """Convert values such as ₹123.45, Rs. 123, commas, etc. to numbers."""
# # #     return pd.to_numeric(
# # #         series.astype(str)
# # #         .str.replace("₹", "", regex=False)
# # #         .str.replace("Rs.", "", regex=False)
# # #         .str.replace("Rs", "", regex=False)
# # #         .str.replace(",", "", regex=False)
# # #         .str.replace(r"[^0-9.\-]", "", regex=True),
# # #         errors="coerce",
# # #     )


# # # from datetime import datetime


# # # def parse_blinkit_date(value):
# # #     """
# # #     Convert Blinkit's different date formats into a real datetime.

# # #     Examples:
# # #         placed today, 9:41 AM
# # #         placed yesterday, 8:10 PM
# # #         placed on, Mon, 22 Jun '26, 1:50 PM
# # #     """

# # #     if pd.isna(value):
# # #         return pd.NaT

# # #     text = str(value).strip()

# # #     if not text:
# # #         return pd.NaT

# # #     now = datetime.now()

# # #     # ---------------------------------------------------------
# # #     # placed today, 9:41 AM
# # #     # ---------------------------------------------------------
# # #     if text.lower().startswith("placed today"):
# # #         try:
# # #             time_part = text.split(",", 1)[1].strip()

# # #             parsed_time = datetime.strptime(
# # #                 time_part,
# # #                 "%I:%M %p"
# # #             ).time()

# # #             return pd.Timestamp(
# # #                 datetime.combine(now.date(), parsed_time)
# # #             )

# # #         except Exception:
# # #             return pd.NaT

# # #     # ---------------------------------------------------------
# # #     # placed yesterday, 9:41 AM
# # #     # ---------------------------------------------------------
# # #     if text.lower().startswith("placed yesterday"):
# # #         try:
# # #             time_part = text.split(",", 1)[1].strip()

# # #             parsed_time = datetime.strptime(
# # #                 time_part,
# # #                 "%I:%M %p"
# # #             ).time()

# # #             yesterday = now.date() - pd.Timedelta(days=1)

# # #             return pd.Timestamp(
# # #                 datetime.combine(yesterday, parsed_time)
# # #             )

# # #         except Exception:
# # #             return pd.NaT

# # #     # ---------------------------------------------------------
# # #     # placed on, Mon, 22 Jun '26, 1:50 PM
# # #     # ---------------------------------------------------------
# # #     if text.lower().startswith("placed on"):
# # #         try:
# # #             clean = text.replace("placed on,", "", 1).strip()

# # #             return pd.to_datetime(
# # #                 clean,
# # #                 format="%a, %d %b '%y, %I:%M %p",
# # #                 errors="coerce"
# # #             )

# # #         except Exception:
# # #             return pd.NaT

# # #     # ---------------------------------------------------------
# # #     # Fallback for normal dates
# # #     # ---------------------------------------------------------
# # #     return pd.to_datetime(
# # #         text,
# # #         errors="coerce"
# # #     )


# # # def load_data(csv_file):

# # #     if not csv_file.exists():
# # #         raise FileNotFoundError(
# # #             f"CSV not found: {csv_file}"
# # #         )

# # #     df = pd.read_csv(csv_file)

# # #     print("\n📄 CSV loaded:")
# # #     print(csv_file)

# # #     print("\n📋 Columns:")
# # #     print(list(df.columns))

# # #     if "Placed" not in df.columns:
# # #         raise ValueError(
# # #             "CSV does not contain a 'Placed' column."
# # #         )

# # #     # Keep original value for debugging
# # #     df["Placed_Raw"] = df["Placed"]

# # #     # ---------------------------------------------------------
# # #     # Parse Blinkit dates
# # #     # ---------------------------------------------------------
# # #     df["Placed"] = df["Placed"].apply(
# # #         parse_blinkit_date
# # #     )

# # #     print("\n📅 DATE PARSING")
# # #     print("-" * 70)

# # #     total_rows = len(df)
# # #     valid_dates = df["Placed"].notna().sum()
# # #     invalid_dates = df["Placed"].isna().sum()

# # #     print(f"Total rows       : {total_rows}")
# # #     print(f"Valid dates      : {valid_dates}")
# # #     print(f"Invalid dates    : {invalid_dates}")

# # #     # ---------------------------------------------------------
# # #     # Show raw values which failed
# # #     # ---------------------------------------------------------
# # #     if invalid_dates > 0:

# # #         print("\n⚠️ Dates that could not be parsed:")

# # #         failed = (
# # #             df.loc[
# # #                 df["Placed"].isna(),
# # #                 "Placed_Raw"
# # #             ]
# # #             .drop_duplicates()
# # #             .head(20)
# # #         )

# # #         for value in failed:
# # #             print(f"   {value}")

# # #     # ---------------------------------------------------------
# # #     # Show date range
# # #     # ---------------------------------------------------------
# # #     valid = df.dropna(subset=["Placed"])

# # #     if not valid.empty:

# # #         print(
# # #             "\n📆 Available date range:"
# # #         )

# # #         print(
# # #             f"   {valid['Placed'].min().strftime('%Y-%m-%d %H:%M')}"
# # #         )

# # #         print(
# # #             f"   → {valid['Placed'].max().strftime('%Y-%m-%d %H:%M')}"
# # #         )

# # #     # ---------------------------------------------------------
# # #     # Convert money columns
# # #     # ---------------------------------------------------------
# # #     for col in [
# # #         "MRP",
# # #         "Product Discount",
# # #         "Item Total",
# # #         "Delivery Charges",
# # #         "Bill Total",
# # #     ]:

# # #         if col in df.columns:

# # #             df[col] = money_to_float(
# # #                 df[col]
# # #             )

# # #     df = df.dropna(
# # #         subset=["Placed"]
# # #     ).copy()

# # #     return df

# # # def make_charts(df, start_date, end_date, output_dir):
# # #     output_dir.mkdir(parents=True, exist_ok=True)

# # #     # Inclusive date filtering.
# # #     start = pd.Timestamp(start_date).normalize()
# # #     end = pd.Timestamp(end_date).normalize() + pd.Timedelta(days=1)

# # #     filtered = df[(df["Placed"] >= start) & (df["Placed"] < end)].copy()

# # #     if filtered.empty:
# # #         print(f"\n❌ No orders found between {start_date} and {end_date}.")
# # #         return

# # #     filtered["Date"] = filtered["Placed"].dt.date

# # #     print("\n" + "=" * 70)
# # #     print("BLINKIT SPENDING ANALYSIS")
# # #     print("=" * 70)
# # #     print(f"Date range : {start_date} → {end_date}")
# # #     print(f"Orders     : {len(filtered)}")

# # #     if "Bill Total" in filtered.columns:
# # #         print(f"Bill total : ₹{filtered['Bill Total'].sum():,.2f}")

# # #     if "Product Discount" in filtered.columns:
# # #         print(f"Discount   : ₹{filtered['Product Discount'].sum():,.2f}")

# # #     print("=" * 70)

# # #     # ---------------------------------------------------------
# # #     # 1. Daily order count
# # #     # ---------------------------------------------------------
# # #     daily_orders = filtered.groupby("Date").size()

# # #     plt.figure(figsize=(12, 6))
# # #     daily_orders.plot(kind="line", marker="o")
# # #     plt.title("Blinkit Orders Per Day")
# # #     plt.xlabel("Date")
# # #     plt.ylabel("Number of Orders")
# # #     plt.xticks(rotation=45)
# # #     plt.grid(True, alpha=0.3)
# # #     plt.tight_layout()
# # #     plt.savefig(output_dir / "daily_order_count.png", dpi=150)
# # #     plt.close()

# # #     # ---------------------------------------------------------
# # #     # 2. Daily spending
# # #     # ---------------------------------------------------------
# # #     if "Bill Total" in filtered.columns:
# # #         daily_spending = filtered.groupby("Date")["Bill Total"].sum()

# # #         plt.figure(figsize=(12, 6))
# # #         daily_spending.plot(kind="line", marker="o")
# # #         plt.title("Blinkit Daily Spending")
# # #         plt.xlabel("Date")
# # #         plt.ylabel("Bill Total (₹)")
# # #         plt.xticks(rotation=45)
# # #         plt.grid(True, alpha=0.3)
# # #         plt.tight_layout()
# # #         plt.savefig(output_dir / "daily_spending.png", dpi=150)
# # #         plt.close()

# # #     # ---------------------------------------------------------
# # #     # 3. MRP vs actual bill total
# # #     # ---------------------------------------------------------
# # #     if {"MRP", "Bill Total"}.issubset(filtered.columns):
# # #         comparison = filtered.groupby("Date")[["MRP", "Bill Total"]].sum()

# # #         plt.figure(figsize=(12, 6))
# # #         comparison.plot(kind="bar", figsize=(12, 6))
# # #         plt.title("MRP vs Actual Bill Total")
# # #         plt.xlabel("Date")
# # #         plt.ylabel("Amount (₹)")
# # #         plt.xticks(rotation=45)
# # #         plt.tight_layout()
# # #         plt.savefig(output_dir / "mrp_vs_bill_total.png", dpi=150)
# # #         plt.close()

# # #     # ---------------------------------------------------------
# # #     # 4. Daily discounts
# # #     # ---------------------------------------------------------
# # #     if "Product Discount" in filtered.columns:
# # #         daily_discount = filtered.groupby("Date")["Product Discount"].sum()

# # #         plt.figure(figsize=(12, 6))
# # #         daily_discount.plot(kind="bar", figsize=(12, 6))
# # #         plt.title("Blinkit Discounts Per Day")
# # #         plt.xlabel("Date")
# # #         plt.ylabel("Discount (₹)")
# # #         plt.xticks(rotation=45)
# # #         plt.tight_layout()
# # #         plt.savefig(output_dir / "daily_discounts.png", dpi=150)
# # #         plt.close()

# # #     # ---------------------------------------------------------
# # #     # 5. Payment method breakdown
# # #     # ---------------------------------------------------------
# # #     if "Payment" in filtered.columns:
# # #         payment_counts = filtered["Payment"].fillna("Unknown").value_counts()

# # #         plt.figure(figsize=(9, 6))
# # #         payment_counts.plot(kind="bar")
# # #         plt.title("Orders by Payment Method")
# # #         plt.xlabel("Payment Method")
# # #         plt.ylabel("Number of Orders")
# # #         plt.xticks(rotation=45, ha="right")
# # #         plt.tight_layout()
# # #         plt.savefig(output_dir / "payment_methods.png", dpi=150)
# # #         plt.close()

# # #     # ---------------------------------------------------------
# # #     # 6. Top products
# # #     #
# # #     # The Items column can contain multiple products in one order.
# # #     # We split common separators and count product names.
# # #     # ---------------------------------------------------------
# # #     if "Items" in filtered.columns:
# # #         items = (
# # #             filtered["Items"]
# # #             .fillna("")
# # #             .astype(str)
# # #             .str.split(r"\s*\|\s*|\s*;\s*|\n+", regex=True)
# # #             .explode()
# # #             .str.strip()
# # #         )

# # #         items = items[items != ""]
# # #         items = items[items.str.lower() != "nan"]

# # #         top_items = items.value_counts().head(15)

# # #         if not top_items.empty:
# # #             plt.figure(figsize=(12, 7))
# # #             top_items.sort_values().plot(kind="barh")
# # #             plt.title("Top 15 Purchased Items")
# # #             plt.xlabel("Number of Occurrences")
# # #             plt.ylabel("Item")
# # #             plt.tight_layout()
# # #             plt.savefig(output_dir / "top_products.png", dpi=150)
# # #             plt.close()

# # #     # ---------------------------------------------------------
# # #     # Save filtered data
# # #     # ---------------------------------------------------------
# # #     filtered_csv = output_dir / "filtered_orders.csv"
# # #     filtered.to_csv(filtered_csv, index=False)

# # #     print("\n📊 Charts created in:")
# # #     print(output_dir.resolve())

# # #     for file in sorted(output_dir.glob("*.png")):
# # #         print(f"   📈 {file.name}")

# # #     print(f"\n📄 Filtered data:")
# # #     print(f"   {filtered_csv.resolve()}")


# # # def main():
# # #     parser = argparse.ArgumentParser(
# # #         description="Analyze Blinkit orders for a selected date range."
# # #     )

# # #     parser.add_argument(
# # #         "start_date",
# # #         help="Start date, e.g. 2026-08-01",
# # #     )

# # #     parser.add_argument(
# # #         "end_date",
# # #         help="End date, e.g. 2026-08-19",
# # #     )

# # #     parser.add_argument(
# # #         "--csv",
# # #         default=str(CSV_FILE),
# # #         help="Path to Blinkit CSV file.",
# # #     )

# # #     args = parser.parse_args()

# # #     try:
# # #         start = pd.Timestamp(args.start_date)
# # #         end = pd.Timestamp(args.end_date)
# # #     except Exception:
# # #         raise SystemExit("❌ Date must be in YYYY-MM-DD format.")

# # #     if start > end:
# # #         raise SystemExit("❌ Start date cannot be after end date.")

# # #     csv_file = Path(args.csv)

# # #     df = load_data(csv_file)

# # #     output_dir = Path(__file__).with_name(
# # #         f"chart_{start.strftime('%Y%m%d')}_{end.strftime('%Y%m%d')}"
# # #     )

# # #     make_charts(
# # #         df,
# # #         start.strftime("%Y-%m-%d"),
# # #         end.strftime("%Y-%m-%d"),
# # #         output_dir,
# # #     )


# # # if __name__ == "__main__":
# # #     main()



# # #!/usr/bin/env python3

# # import argparse
# # import re
# # from pathlib import Path

# # import pandas as pd
# # import matplotlib.pyplot as plt
# # from matplotlib.patches import FancyBboxPatch
# # from matplotlib.ticker import FuncFormatter


# # # ============================================================
# # # CONFIG
# # # ============================================================

# # CSV_FILE = Path(__file__).with_name("blinkit_order_details.csv")


# # # ============================================================
# # # MONEY
# # # ============================================================

# # def money_to_float(value):
# #     """
# #     Convert:
# #         ₹1,234
# #         -₹640
# #         ₹359
# #         FREE
# #         Rs. 123
# #     into numeric values.
# #     """

# #     if pd.isna(value):
# #         return 0.0

# #     text = str(value).strip()

# #     if text.upper() == "FREE":
# #         return 0.0

# #     negative = "-" in text

# #     text = (
# #         text.replace("₹", "")
# #         .replace("Rs.", "")
# #         .replace("Rs", "")
# #         .replace(",", "")
# #     )

# #     match = re.search(r"\d+(?:\.\d+)?", text)

# #     if not match:
# #         return 0.0

# #     number = float(match.group())

# #     if negative:
# #         number = -number

# #     return number


# # # ============================================================
# # # DATE PARSER
# # # ============================================================

# # def parse_blinkit_date(value, reference_date=None):
# #     """
# #     Blinkit produces dates such as:

# #         placed on Mon, 17 Aug'26, 3:04 PM
# #         placed on Fri, 14 Aug'26, 9:21 AM
# #         placed today, 9:41 AM

# #     Convert them into pandas timestamps.
# #     """

# #     if pd.isna(value):
# #         return pd.NaT

# #     text = str(value).strip()

# #     if not text:
# #         return pd.NaT

# #     if reference_date is None:
# #         reference_date = pd.Timestamp.today().normalize()

# #     # --------------------------------------------------------
# #     # TODAY
# #     # --------------------------------------------------------

# #     today_match = re.search(
# #         r"placed\s+today,\s*(\d{1,2}:\d{2}\s*[AP]M)",
# #         text,
# #         re.IGNORECASE,
# #     )

# #     if today_match:
# #         time_text = today_match.group(1)

# #         try:
# #             parsed_time = pd.to_datetime(
# #                 time_text,
# #                 format="%I:%M %p",
# #             )

# #             return (
# #                 reference_date
# #                 + pd.Timedelta(
# #                     hours=parsed_time.hour,
# #                     minutes=parsed_time.minute,
# #                 )
# #             )

# #         except Exception:
# #             return pd.NaT

# #     # --------------------------------------------------------
# #     # YESTERDAY
# #     # --------------------------------------------------------

# #     yesterday_match = re.search(
# #         r"placed\s+yesterday,\s*(\d{1,2}:\d{2}\s*[AP]M)",
# #         text,
# #         re.IGNORECASE,
# #     )

# #     if yesterday_match:
# #         time_text = yesterday_match.group(1)

# #         try:
# #             parsed_time = pd.to_datetime(
# #                 time_text,
# #                 format="%I:%M %p",
# #             )

# #             date_value = reference_date - pd.Timedelta(days=1)

# #             return (
# #                 date_value
# #                 + pd.Timedelta(
# #                     hours=parsed_time.hour,
# #                     minutes=parsed_time.minute,
# #                 )
# #             )

# #         except Exception:
# #             return pd.NaT

# #     # --------------------------------------------------------
# #     # NORMAL BLINKIT DATE
# #     #
# #     # Example:
# #     # placed on Mon, 17 Aug'26, 3:04 PM
# #     # --------------------------------------------------------

# #     match = re.search(
# #         r"(\d{1,2}\s+[A-Za-z]{3}'\d{2})\s*,\s*"
# #         r"(\d{1,2}:\d{2}\s*[AP]M)",
# #         text,
# #         re.IGNORECASE,
# #     )

# #     if match:

# #         date_part = match.group(1)
# #         time_part = match.group(2)

# #         try:
# #             date_value = pd.to_datetime(
# #                 date_part,
# #                 format="%d %b'%y",
# #             )

# #             time_value = pd.to_datetime(
# #                 time_part,
# #                 format="%I:%M %p",
# #             )

# #             return (
# #                 date_value
# #                 + pd.Timedelta(
# #                     hours=time_value.hour,
# #                     minutes=time_value.minute,
# #                 )
# #             )

# #         except Exception:
# #             pass

# #     return pd.NaT


# # # ============================================================
# # # ITEM PARSER
# # # ============================================================

# # def parse_items(item_text):
# #     """
# #     Convert Blinkit Items field into individual item records.

# #     Example:

# #     Amul Taaza Toned Milk | 1 ltr x 10 |
# #     Gyan Classic Pasteurised Salted Butter | 500 g x 1

# #     becomes:

# #         Amul Taaza Toned Milk -> 10
# #         Gyan Classic Pasteurised Salted Butter -> 1
# #     """

# #     if pd.isna(item_text):
# #         return []

# #     text = str(item_text).strip()

# #     if not text:
# #         return []

# #     # Remove common trailing garbage generated by extractor.
# #     text = re.sub(
# #         r"\s*\|\s*Order id.*$",
# #         "",
# #         text,
# #         flags=re.IGNORECASE,
# #     )

# #     parts = [
# #         x.strip()
# #         for x in re.split(r"\s*\|\s*", text)
# #         if x.strip()
# #     ]

# #     items = []

# #     i = 0

# #     while i < len(parts):

# #         name = parts[i]

# #         # Skip obvious non-item fields
# #         if name.lower() in {
# #             "order id",
# #             "free",
# #             "nan",
# #         }:
# #             i += 1
# #             continue

# #         quantity = 1

# #         # ----------------------------------------------------
# #         # Current part may contain:
# #         #
# #         # "Amul Taaza Toned Milk | 1 ltr x 10"
# #         #
# #         # ----------------------------------------------------

# #         if i + 1 < len(parts):

# #             next_part = parts[i + 1]

# #             qty_match = re.search(
# #                 r"x\s*(\d+)\s*$",
# #                 next_part,
# #                 re.IGNORECASE,
# #             )

# #             if qty_match:

# #                 quantity = int(qty_match.group(1))

# #                 items.append(
# #                     {
# #                         "Item": name,
# #                         "Quantity": quantity,
# #                     }
# #                 )

# #                 i += 2
# #                 continue

# #         # ----------------------------------------------------
# #         # Sometimes item and quantity are in same string
# #         # ----------------------------------------------------

# #         same_line = re.search(
# #             r"^(.*?)\s*\|\s*.*?\bx\s*(\d+)\s*$",
# #             name,
# #             re.IGNORECASE,
# #         )

# #         if same_line:

# #             item_name = same_line.group(1).strip()
# #             quantity = int(same_line.group(2))

# #             items.append(
# #                 {
# #                     "Item": item_name,
# #                     "Quantity": quantity,
# #                 }
# #             )

# #         else:

# #             items.append(
# #                 {
# #                     "Item": name,
# #                     "Quantity": quantity,
# #                 }
# #             )

# #         i += 1

# #     return items


# # # ============================================================
# # # LOAD DATA
# # # ============================================================

# # def load_data(csv_file):

# #     if not csv_file.exists():
# #         raise FileNotFoundError(
# #             f"\n❌ CSV not found:\n{csv_file}"
# #         )

# #     print("\n📄 Loading CSV:")
# #     print(csv_file.resolve())

# #     df = pd.read_csv(csv_file)

# #     print("\n📋 Columns:")
# #     print(list(df.columns))

# #     if "Placed" not in df.columns:
# #         raise ValueError(
# #             "\n❌ CSV does not contain a 'Placed' column."
# #         )

# #     # --------------------------------------------------------
# #     # DATE PARSING
# #     # --------------------------------------------------------

# #     print("\n📅 Parsing Blinkit dates...")

# #     reference_date = pd.Timestamp.today().normalize()

# #     df["ParsedDate"] = df["Placed"].apply(
# #         lambda x: parse_blinkit_date(
# #             x,
# #             reference_date,
# #         )
# #     )

# #     valid = df["ParsedDate"].notna().sum()
# #     invalid = df["ParsedDate"].isna().sum()

# #     print(f"Total rows  : {len(df)}")
# #     print(f"Valid dates : {valid}")
# #     print(f"Invalid     : {invalid}")

# #     if invalid > 0:

# #         invalid_values = (
# #             df.loc[df["ParsedDate"].isna(), "Placed"]
# #             .dropna()
# #             .unique()
# #         )

# #         print("\n⚠️ Unparsed values:")

# #         for value in invalid_values[:20]:
# #             print(f"   {value}")

# #     # --------------------------------------------------------
# #     # MONEY
# #     # --------------------------------------------------------

# #     money_columns = [
# #         "MRP",
# #         "Product Discount",
# #         "Item Total",
# #         "Delivery Charges",
# #         "Bill Total",
# #     ]

# #     for col in money_columns:

# #         if col in df.columns:
# #             df[col] = df[col].apply(money_to_float)

# #     # --------------------------------------------------------
# #     # REMOVE INVALID DATES
# #     # --------------------------------------------------------

# #     df = df.dropna(
# #         subset=["ParsedDate"]
# #     ).copy()

# #     # --------------------------------------------------------
# #     # DATE ONLY
# #     # --------------------------------------------------------

# #     df["Date"] = df["ParsedDate"].dt.normalize()

# #     # --------------------------------------------------------
# #     # ITEM DETAILS
# #     # --------------------------------------------------------

# #     item_rows = []

# #     for _, row in df.iterrows():

# #         parsed_items = parse_items(
# #             row.get("Items", "")
# #         )

# #         for item in parsed_items:

# #             item_rows.append(
# #                 {
# #                     "Order ID": row.get("Order ID"),
# #                     "Date": row["Date"],
# #                     "Item": item["Item"],
# #                     "Quantity": item["Quantity"],
# #                 }
# #             )

# #     item_df = pd.DataFrame(item_rows)

# #     return df, item_df


# # # ============================================================
# # # DASHBOARD HELPERS
# # # ============================================================

# # def add_card(
# #     fig,
# #     x,
# #     y,
# #     width,
# #     height,
# #     title,
# #     value,
# #     subtitle,
# # ):

# #     card = FancyBboxPatch(
# #         (x, y),
# #         width,
# #         height,
# #         boxstyle="round,pad=0.008,rounding_size=0.015",
# #         transform=fig.transFigure,
# #         linewidth=1,
# #         facecolor="white",
# #         edgecolor="#D0D7DE",
# #     )

# #     fig.patches.append(card)

# #     fig.text(
# #         x + width / 2,
# #         y + height * 0.72,
# #         title,
# #         ha="center",
# #         va="center",
# #         fontsize=10,
# #         fontweight="bold",
# #     )

# #     fig.text(
# #         x + width / 2,
# #         y + height * 0.43,
# #         value,
# #         ha="center",
# #         va="center",
# #         fontsize=18,
# #         fontweight="bold",
# #     )

# #     fig.text(
# #         x + width / 2,
# #         y + height * 0.16,
# #         subtitle,
# #         ha="center",
# #         va="center",
# #         fontsize=8,
# #     )


# # def format_rupees(value):

# #     return f"₹{value:,.0f}"


# # # ============================================================
# # # DASHBOARD
# # # ============================================================

# # def create_dashboard(
# #     df,
# #     item_df,
# #     start_date,
# #     end_date,
# #     output_dir,
# # ):

# #     output_dir.mkdir(
# #         parents=True,
# #         exist_ok=True,
# #     )

# #     # ========================================================
# #     # FILTER
# #     # ========================================================

# #     start = pd.Timestamp(start_date).normalize()

# #     end = (
# #         pd.Timestamp(end_date).normalize()
# #         + pd.Timedelta(days=1)
# #     )

# #     filtered = df[
# #         (df["ParsedDate"] >= start)
# #         & (df["ParsedDate"] < end)
# #     ].copy()

# #     filtered_items = item_df[
# #         (item_df["Date"] >= start)
# #         & (item_df["Date"] < end)
# #     ].copy()

# #     if filtered.empty:

# #         print(
# #             f"\n❌ No orders found between "
# #             f"{start_date} and {end_date}."
# #         )

# #         print("\nAvailable dates:")

# #         available = (
# #             df["Date"]
# #             .drop_duplicates()
# #             .sort_values()
# #         )

# #         for date in available:
# #             print(
# #                 f"   {date.strftime('%Y-%m-%d')}"
# #             )

# #         return

# #     # ========================================================
# #     # METRICS
# #     # ========================================================

# #     total_spend = (
# #         filtered["Bill Total"].sum()
# #         if "Bill Total" in filtered.columns
# #         else 0
# #     )

# #     total_quantity = (
# #         filtered_items["Quantity"].sum()
# #         if not filtered_items.empty
# #         else 0
# #     )

# #     total_item_records = (
# #         len(filtered_items)
# #         if not filtered_items.empty
# #         else 0
# #     )

# #     total_invoices = len(filtered)

# #     number_of_days = (
# #         filtered["Date"]
# #         .nunique()
# #     )

# #     # ========================================================
# #     # DAILY DATA
# #     # ========================================================

# #     daily_spend = (
# #         filtered
# #         .groupby("Date")["Bill Total"]
# #         .sum()
# #     )

# #     daily_quantity = (
# #         filtered_items
# #         .groupby("Date")["Quantity"]
# #         .sum()
# #         if not filtered_items.empty
# #         else pd.Series(dtype=float)
# #     )

# #     # Fill missing dates

# #     all_dates = pd.date_range(
# #         start=start,
# #         end=end - pd.Timedelta(days=1),
# #         freq="D",
# #     )

# #     daily_spend = (
# #         daily_spend
# #         .reindex(all_dates, fill_value=0)
# #     )

# #     daily_quantity = (
# #         daily_quantity
# #         .reindex(all_dates, fill_value=0)
# #     )

# #     # Only keep dates where something happened

# #     active_dates = daily_spend[
# #         daily_spend > 0
# #     ].index

# #     # ========================================================
# #     # TOP ITEMS
# #     # ========================================================

# #     if not filtered_items.empty:

# #         top_items = (
# #             filtered_items
# #             .groupby("Item")["Quantity"]
# #             .sum()
# #             .sort_values(ascending=False)
# #             .head(10)
# #         )

# #     else:

# #         top_items = pd.Series(
# #             dtype=float
# #         )

# #     # ========================================================
# #     # PAYMENT
# #     # ========================================================

# #     if "Payment" in filtered.columns:

# #         payment_counts = (
# #             filtered["Payment"]
# #             .fillna("Unknown")
# #             .value_counts()
# #         )

# #     else:

# #         payment_counts = pd.Series(
# #             dtype=float
# #         )

# #     # ========================================================
# #     # CREATE FIGURE
# #     # ========================================================

# #     fig = plt.figure(
# #         figsize=(18, 11),
# #         facecolor="#F5F7FA",
# #     )

# #     # ========================================================
# #     # TITLE
# #     # ========================================================

# #     fig.text(
# #         0.5,
# #         0.965,
# #         "BLINKIT PURCHASE ANALYSIS DASHBOARD",
# #         ha="center",
# #         va="center",
# #         fontsize=22,
# #         fontweight="bold",
# #     )

# #     # ========================================================
# #     # TOP CARDS
# #     # ========================================================

# #     card_y = 0.855
# #     card_h = 0.085
# #     gap = 0.012
# #     card_w = (
# #         0.94 - gap * 4
# #     ) / 5

# #     cards = [
# #         (
# #             "TOTAL SPEND",
# #             format_rupees(total_spend),
# #             "Across all invoices",
# #         ),
# #         (
# #             "TOTAL QUANTITY",
# #             f"{int(total_quantity)}",
# #             "Units Purchased",
# #         ),
# #         (
# #             "TOTAL ITEM RECORDS",
# #             f"{total_item_records}",
# #             "Unique Item Rows",
# #         ),
# #         (
# #             "TOTAL INVOICES",
# #             f"{total_invoices}",
# #             f"Across {number_of_days} Dates",
# #         ),
# #         (
# #             "DATE RANGE",
# #             f"{start.strftime('%d %b')} – "
# #             f"{(end - pd.Timedelta(days=1)).strftime('%d %b')}",
# #             f"{number_of_days} Days",
# #         ),
# #     ]

# #     for i, card in enumerate(cards):

# #         x = 0.03 + i * (card_w + gap)

# #         add_card(
# #             fig,
# #             x,
# #             card_y,
# #             card_w,
# #             card_h,
# #             card[0],
# #             card[1],
# #             card[2],
# #         )

# #     # ========================================================
# #     # AXES
# #     # ========================================================

# #     ax1 = fig.add_axes(
# #         [0.04, 0.53, 0.28, 0.28]
# #     )

# #     ax2 = fig.add_axes(
# #         [0.36, 0.53, 0.28, 0.28]
# #     )

# #     ax3 = fig.add_axes(
# #         [0.68, 0.53, 0.28, 0.28]
# #     )

# #     ax4 = fig.add_axes(
# #         [0.04, 0.13, 0.28, 0.28]
# #     )

# #     ax5 = fig.add_axes(
# #         [0.36, 0.13, 0.28, 0.28]
# #     )

# #     ax6 = fig.add_axes(
# #         [0.68, 0.13, 0.28, 0.28]
# #     )

# #     # ========================================================
# #     # 1. SPEND TREND
# #     # ========================================================

# #     spend_plot = daily_spend[
# #         daily_spend > 0
# #     ]

# #     if not spend_plot.empty:

# #         bars = ax1.bar(
# #             range(len(spend_plot)),
# #             spend_plot.values,
# #         )

# #         ax1.set_xticks(
# #             range(len(spend_plot))
# #         )

# #         ax1.set_xticklabels(
# #             [
# #                 d.strftime("%d %b")
# #                 for d in spend_plot.index
# #             ],
# #             rotation=0,
# #         )

# #         for bar, value in zip(
# #             bars,
# #             spend_plot.values,
# #         ):

# #             ax1.text(
# #                 bar.get_x()
# #                 + bar.get_width() / 2,
# #                 bar.get_height(),
# #                 f"{value:,.0f}",
# #                 ha="center",
# #                 va="bottom",
# #                 fontsize=9,
# #                 fontweight="bold",
# #             )

# #     ax1.set_title(
# #         "SPEND TREND BY DATE (₹)",
# #         fontweight="bold",
# #     )

# #     ax1.set_ylabel("₹")

# #     ax1.grid(
# #         axis="y",
# #         alpha=0.2,
# #     )

# #     # ========================================================
# #     # 2. QUANTITY TREND
# #     # ========================================================

# #     qty_plot = daily_quantity[
# #         daily_quantity > 0
# #     ]

# #     if not qty_plot.empty:

# #         ax2.plot(
# #             range(len(qty_plot)),
# #             qty_plot.values,
# #             marker="o",
# #             linewidth=2,
# #         )

# #         ax2.set_xticks(
# #             range(len(qty_plot))
# #         )

# #         ax2.set_xticklabels(
# #             [
# #                 d.strftime("%d %b")
# #                 for d in qty_plot.index
# #             ]
# #         )

# #         for i, value in enumerate(
# #             qty_plot.values
# #         ):

# #             ax2.text(
# #                 i,
# #                 value + max(qty_plot.values) * 0.03,
# #                 f"{int(value)}",
# #                 ha="center",
# #                 fontweight="bold",
# #             )

# #     ax2.set_title(
# #         "QUANTITY TREND BY DATE (Units)",
# #         fontweight="bold",
# #     )

# #     ax2.set_ylabel("Units")

# #     ax2.grid(
# #         alpha=0.2
# #     )

# #     # ========================================================
# #     # 3. TOP ITEMS
# #     # ========================================================

# #     if not top_items.empty:

# #         top_items = top_items.sort_values()

# #         ax3.barh(
# #             range(len(top_items)),
# #             top_items.values,
# #         )

# #         ax3.set_yticks(
# #             range(len(top_items))
# #         )

# #         ax3.set_yticklabels(
# #             top_items.index,
# #             fontsize=8,
# #         )

# #         for i, value in enumerate(
# #             top_items.values
# #         ):

# #             ax3.text(
# #                 value + 0.3,
# #                 i,
# #                 f"{int(value)}",
# #                 va="center",
# #                 fontsize=8,
# #                 fontweight="bold",
# #             )

# #     ax3.set_title(
# #         "QUANTITY BY ITEM (Top 10)",
# #         fontweight="bold",
# #     )

# #     ax3.set_xlabel("Units")

# #     # ========================================================
# #     # 4. SPEND PIE
# #     # ========================================================

# #     spend_pie = daily_spend[
# #         daily_spend > 0
# #     ]

# #     if not spend_pie.empty:

# #         wedges, _, _ = ax4.pie(
# #             spend_pie.values,
# #             autopct="%1.1f%%",
# #             startangle=90,
# #             textprops={
# #                 "fontsize": 9
# #             },
# #         )

# #         legend_labels = [
# #             f"{d.strftime('%d %b')} : "
# #             f"₹{v:,.0f}"
# #             for d, v in spend_pie.items()
# #         ]

# #         ax4.legend(
# #             wedges,
# #             legend_labels,
# #             loc="center left",
# #             bbox_to_anchor=(1, 0.5),
# #             fontsize=8,
# #         )

# #     ax4.set_title(
# #         "SPEND BY DATE (Share %)",
# #         fontweight="bold",
# #     )

# #     # ========================================================
# #     # 5. PAYMENT
# #     # ========================================================

# #     if not payment_counts.empty:

# #         payment_counts.plot(
# #             kind="bar",
# #             ax=ax5,
# #         )

# #         ax5.set_title(
# #             "ORDERS BY PAYMENT METHOD",
# #             fontweight="bold",
# #         )

# #         ax5.set_ylabel(
# #             "Number of Orders"
# #         )

# #         ax5.tick_params(
# #             axis="x",
# #             rotation=30,
# #         )

# #         for container in ax5.containers:

# #             ax5.bar_label(
# #                 container,
# #                 fontsize=8,
# #             )

# #     # ========================================================
# #     # 6. SUMMARY
# #     # ========================================================

# #     ax6.axis("off")

# #     max_spend_date = (
# #         daily_spend.idxmax()
# #     )

# #     max_spend = (
# #         daily_spend.max()
# #     )

# #     if not daily_quantity.empty:

# #         max_qty_date = (
# #             daily_quantity.idxmax()
# #         )

# #         max_qty = (
# #             daily_quantity.max()
# #         )

# #     else:

# #         max_qty_date = None
# #         max_qty = 0

# #     summary = (
# #         "KEY INSIGHTS\n\n"
# #         f"Maximum spending:\n"
# #         f"{max_spend_date.strftime('%d %b %Y')}"
# #         f"  —  ₹{max_spend:,.0f}\n\n"
# #         f"Maximum quantity:\n"
# #         f"{max_qty_date.strftime('%d %b %Y') if max_qty_date is not None else 'N/A'}"
# #         f"  —  {int(max_qty)} units\n\n"
# #         f"Average invoice value:\n"
# #         f"₹{total_spend / total_invoices:,.0f}\n\n"
# #         f"Total savings / discount:\n"
# #         f"₹{abs(filtered['Product Discount'].sum()):,.0f}"
# #         if "Product Discount" in filtered.columns
# #         else ""
# #     )

# #     ax6.text(
# #         0.05,
# #         0.95,
# #         summary,
# #         va="top",
# #         fontsize=11,
# #         linespacing=1.7,
# #     )

# #     ax6.set_title(
# #         "KEY INSIGHTS",
# #         fontweight="bold",
# #     )

# #     # ========================================================
# #     # FOOTER
# #     # ========================================================

# #     fig.text(
# #         0.5,
# #         0.025,
# #         "Generated from Blinkit order history",
# #         ha="center",
# #         fontsize=8,
# #     )

# #     # ========================================================
# #     # SAVE
# #     # ========================================================

# #     dashboard_file = (
# #         output_dir / "blinkit_dashboard.png"
# #     )

# #     plt.savefig(
# #         dashboard_file,
# #         dpi=180,
# #         bbox_inches="tight",
# #     )

# #     plt.close(fig)

# #     # ========================================================
# #     # SAVE FILTERED CSV
# #     # ========================================================

# #     filtered_file = (
# #         output_dir / "filtered_orders.csv"
# #     )

# #     filtered.to_csv(
# #         filtered_file,
# #         index=False,
# #     )

# #     # ========================================================
# #     # SAVE ITEM DATA
# #     # ========================================================

# #     if not filtered_items.empty:

# #         filtered_items.to_csv(
# #             output_dir / "item_analysis.csv",
# #             index=False,
# #         )

# #     # ========================================================
# #     # PRINT RESULTS
# #     # ========================================================

# #     print("\n")
# #     print("=" * 70)
# #     print("🎉 BLINKIT DASHBOARD CREATED")
# #     print("=" * 70)

# #     print(
# #         f"\n📅 Date Range:"
# #         f" {start.strftime('%d %b %Y')}"
# #         f" → "
# #         f"{(end - pd.Timedelta(days=1)).strftime('%d %b %Y')}"
# #     )

# #     print(
# #         f"\n💰 Total Spend : ₹{total_spend:,.2f}"
# #     )

# #     print(
# #         f"📦 Quantity    : {int(total_quantity)}"
# #     )

# #     print(
# #         f"🧾 Invoices    : {total_invoices}"
# #     )

# #     print(
# #         f"🛒 Item Rows   : {total_item_records}"
# #     )

# #     print(
# #         f"\n📊 Dashboard:"
# #     )

# #     print(
# #         dashboard_file.resolve()
# #     )

# #     print(
# #         f"\n📄 Filtered CSV:"
# #     )

# #     print(
# #         filtered_file.resolve()
# #     )

# #     print("\n" + "=" * 70)


# # # ============================================================
# # # MAIN
# # # ============================================================

# # def main():

# #     parser = argparse.ArgumentParser(
# #         description=(
# #             "Create Blinkit Purchase Analysis Dashboard"
# #         )
# #     )

# #     parser.add_argument(
# #         "start_date",
# #         help="Start date YYYY-MM-DD",
# #     )

# #     parser.add_argument(
# #         "end_date",
# #         help="End date YYYY-MM-DD",
# #     )

# #     parser.add_argument(
# #         "--csv",
# #         default=str(CSV_FILE),
# #         help="Blinkit order details CSV",
# #     )

# #     args = parser.parse_args()

# #     # --------------------------------------------------------
# #     # Validate dates
# #     # --------------------------------------------------------

# #     try:

# #         start = pd.Timestamp(
# #             args.start_date
# #         )

# #         end = pd.Timestamp(
# #             args.end_date
# #         )

# #     except Exception:

# #         raise SystemExit(
# #             "❌ Date must be YYYY-MM-DD"
# #         )

# #     if start > end:

# #         raise SystemExit(
# #             "❌ Start date cannot be after end date."
# #         )

# #     # --------------------------------------------------------
# #     # Load
# #     # --------------------------------------------------------

# #     df, item_df = load_data(
# #         Path(args.csv)
# #     )

# #     # --------------------------------------------------------
# #     # Output directory
# #     # --------------------------------------------------------

# #     output_dir = Path(__file__).with_name(
# #         f"chart_"
# #         f"{start.strftime('%Y%m%d')}_"
# #         f"{end.strftime('%Y%m%d')}"
# #     )

# #     # --------------------------------------------------------
# #     # Dashboard
# #     # --------------------------------------------------------

# #     create_dashboard(
# #         df,
# #         item_df,
# #         start.strftime("%Y-%m-%d"),
# #         end.strftime("%Y-%m-%d"),
# #         output_dir,
# #     )


# # if __name__ == "__main__":
# #     main()




# #!/usr/bin/env python3

# import argparse
# import re
# from pathlib import Path

# import pandas as pd
# import matplotlib.pyplot as plt
# from matplotlib.patches import FancyBboxPatch


# # ============================================================
# # CONFIG
# # ============================================================

# CSV_FILE = Path(__file__).with_name("blinkit_order_details.csv")


# # ============================================================
# # MONEY
# # ============================================================

# def money_to_float(series):
#     """
#     Convert:
#         ₹1,234
#         ₹999.50
#         -₹50
#         Rs. 123
#         FREE
#     into numeric values.
#     """

#     s = series.fillna("").astype(str).str.strip()

#     free_mask = s.str.upper().eq("FREE")

#     s = (
#         s.str.replace("₹", "", regex=False)
#         .str.replace("Rs.", "", regex=False)
#         .str.replace("Rs", "", regex=False)
#         .str.replace(",", "", regex=False)
#         .str.replace(r"[^0-9.\-]", "", regex=True)
#     )

#     result = pd.to_numeric(s, errors="coerce")

#     result.loc[free_mask] = 0

#     return result


# # ============================================================
# # DATE PARSING
# # ============================================================

# def parse_blinkit_date(value):
#     """
#     Blinkit examples:

#         placed today, 9:41 AM
#         placed on Mon, 17 Aug'26, 3:04 PM
#         placed on Fri, 14 Aug'26, 9:21 AM

#     Convert them into pandas timestamps.
#     """

#     if pd.isna(value):
#         return pd.NaT

#     text = str(value).strip()

#     if not text:
#         return pd.NaT

#     # --------------------------------------------------------
#     # placed on Mon, 17 Aug'26, 3:04 PM
#     # --------------------------------------------------------

#     match = re.search(
#         r"placed\s+on\s+\w+,\s+"
#         r"(\d{1,2})\s+"
#         r"([A-Za-z]{3})"
#         r"'?(\d{2,4}),\s+"
#         r"(\d{1,2}:\d{2}\s*[APap][Mm])",
#         text,
#         re.IGNORECASE,
#     )

#     if match:

#         day = match.group(1)
#         month = match.group(2)
#         year = match.group(3)
#         time = match.group(4)

#         if len(year) == 2:
#             year = "20" + year

#         date_string = f"{day} {month} {year} {time}"

#         try:
#             return pd.to_datetime(
#                 date_string,
#                 format="%d %b %Y %I:%M %p",
#                 errors="coerce",
#             )
#         except Exception:
#             return pd.NaT

#     # --------------------------------------------------------
#     # placed today, 9:41 AM
#     # --------------------------------------------------------

#     match = re.search(
#         r"placed\s+today,\s*(\d{1,2}:\d{2}\s*[APap][Mm])",
#         text,
#         re.IGNORECASE,
#     )

#     if match:

#         today = pd.Timestamp.today().normalize()

#         try:
#             time_value = pd.to_datetime(
#                 match.group(1),
#                 format="%I:%M %p",
#             )

#             return today + pd.Timedelta(
#                 hours=time_value.hour,
#                 minutes=time_value.minute,
#             )

#         except Exception:
#             return pd.NaT

#     # --------------------------------------------------------
#     # Fallback
#     # --------------------------------------------------------

#     return pd.to_datetime(text, errors="coerce")


# # ============================================================
# # ITEM PARSER
# # ============================================================

# def parse_items(value):
#     """
#     Parse Blinkit Items field.

#     Example:

#     Amul Taaza Toned Milk | 1 ltr x 10 |
#     Gyan Classic Pasteurised Salted Butter | 500 g x 1 |
#     -₹10 | FREE | Order id

#     Returns:

#         [
#             {
#                 "item": "Amul Taaza Toned Milk",
#                 "quantity": 10
#             },
#             {
#                 "item": "Gyan Classic Pasteurised Salted Butter",
#                 "quantity": 1
#             }
#         ]
#     """

#     if pd.isna(value):
#         return []

#     text = str(value)

#     results = []

#     # --------------------------------------------------------
#     # Find:
#     #
#     # PRODUCT | SIZE x QUANTITY
#     #
#     # Examples:
#     # Milk | 1 ltr x 10
#     # Bread | 400 g x 2
#     # Butter | 500 g x 1
#     # --------------------------------------------------------

#     pattern = re.compile(
#         r"([^|]+?)"
#         r"\s*\|\s*"
#         r"([^|]*?)"
#         r"\bx\s*(\d+)\b",
#         re.IGNORECASE,
#     )

#     matches = pattern.findall(text)

#     for product, size, quantity in matches:

#         product = product.strip()
#         size = size.strip()

#         # Remove obvious footer information
#         if not product:
#             continue

#         if product.lower() in {
#             "order id",
#             "free",
#         }:
#             continue

#         # Remove trailing price-like text
#         product = re.sub(
#             r"\s*[-+]?₹?\s*\d+(?:\.\d+)?\s*$",
#             "",
#             product,
#         ).strip()

#         quantity = int(quantity)

#         results.append(
#             {
#                 "item": product,
#                 "quantity": quantity,
#                 "size": size,
#             }
#         )

#     return results


# # ============================================================
# # LOAD DATA
# # ============================================================

# def load_data(csv_file):

#     if not csv_file.exists():
#         raise FileNotFoundError(
#             f"\n❌ CSV not found:\n{csv_file}"
#         )

#     print("\n📄 Loading CSV:")
#     print(csv_file.resolve())

#     df = pd.read_csv(csv_file)

#     print("\n📋 Columns:")
#     print(list(df.columns))

#     if "Placed" not in df.columns:
#         raise ValueError(
#             "\n❌ CSV does not contain 'Placed'."
#         )

#     # --------------------------------------------------------
#     # DATE
#     # --------------------------------------------------------

#     print("\n📅 Parsing Blinkit dates...")

#     df["Placed Original"] = df["Placed"]

#     df["Placed"] = df["Placed"].apply(parse_blinkit_date)

#     valid = df["Placed"].notna().sum()
#     invalid = df["Placed"].isna().sum()

#     print(f"   Total rows  : {len(df)}")
#     print(f"   Valid dates : {valid}")
#     print(f"   Invalid     : {invalid}")

#     if invalid > 0:

#         invalid_values = (
#             df.loc[df["Placed"].isna(), "Placed Original"]
#             .dropna()
#             .astype(str)
#             .unique()
#         )

#         print("\n⚠️ Unparsed date examples:")

#         for value in invalid_values[:10]:
#             print("   ", value)

#     # --------------------------------------------------------
#     # MONEY
#     # --------------------------------------------------------

#     money_columns = [
#         "MRP",
#         "Product Discount",
#         "Item Total",
#         "Delivery Charges",
#         "Bill Total",
#     ]

#     for column in money_columns:

#         if column in df.columns:
#             df[column] = money_to_float(df[column])

#     df = df.dropna(subset=["Placed"]).copy()

#     return df


# # ============================================================
# # EXTRACT ITEM DATA
# # ============================================================

# def build_item_dataframe(filtered):

#     rows = []

#     if "Items" not in filtered.columns:
#         return pd.DataFrame(
#             columns=[
#                 "Order ID",
#                 "Date",
#                 "item",
#                 "quantity",
#             ]
#         )

#     for _, row in filtered.iterrows():

#         parsed = parse_items(row["Items"])

#         for item in parsed:

#             rows.append(
#                 {
#                     "Order ID": row.get("Order ID"),
#                     "Date": row["Placed"].date(),
#                     "item": item["item"],
#                     "quantity": item["quantity"],
#                     "size": item["size"],
#                 }
#             )

#     return pd.DataFrame(rows)


# # ============================================================
# # FORMAT MONEY
# # ============================================================

# def format_money(value):

#     if pd.isna(value):
#         return "₹0"

#     return f"₹{value:,.0f}"


# # ============================================================
# # DASHBOARD
# # ============================================================

# def create_dashboard(
#     filtered,
#     start_date,
#     end_date,
#     output_dir,
# ):

#     output_dir.mkdir(
#         parents=True,
#         exist_ok=True,
#     )

#     # --------------------------------------------------------
#     # ITEM DATA
#     # --------------------------------------------------------

#     item_df = build_item_dataframe(filtered)

#     # --------------------------------------------------------
#     # DAILY DATA
#     # --------------------------------------------------------

#     filtered["Date"] = filtered["Placed"].dt.date

#     daily = (
#         filtered
#         .groupby("Date")
#         .agg(
#             spend=("Bill Total", "sum"),
#             orders=("Order ID", "count"),
#         )
#         .reset_index()
#     )

#     # Quantity per date
#     if not item_df.empty:

#         daily_quantity = (
#             item_df
#             .groupby("Date")["quantity"]
#             .sum()
#             .reset_index()
#             .rename(
#                 columns={
#                     "quantity": "quantity"
#                 }
#             )
#         )

#         daily = daily.merge(
#             daily_quantity,
#             on="Date",
#             how="left",
#         )

#     else:

#         daily["quantity"] = 0

#     daily["quantity"] = daily["quantity"].fillna(0)

#     # --------------------------------------------------------
#     # TOTALS
#     # --------------------------------------------------------

#     total_spend = filtered["Bill Total"].sum()

#     total_quantity = item_df["quantity"].sum() if not item_df.empty else 0

#     total_item_records = (
#         len(item_df)
#         if not item_df.empty
#         else 0
#     )

#     total_invoices = filtered["Order ID"].nunique()

#     total_discount = (
#         abs(filtered["Product Discount"].sum())
#         if "Product Discount" in filtered.columns
#         else 0
#     )

#     average_invoice = (
#         total_spend / total_invoices
#         if total_invoices
#         else 0
#     )

#     # --------------------------------------------------------
#     # MAX VALUES
#     # --------------------------------------------------------

#     max_spend_row = daily.loc[
#         daily["spend"].idxmax()
#     ]

#     max_quantity_row = daily.loc[
#         daily["quantity"].idxmax()
#     ]

#     # --------------------------------------------------------
#     # TOP ITEMS
#     # --------------------------------------------------------

#     if not item_df.empty:

#         top_items = (
#             item_df
#             .groupby("item")["quantity"]
#             .sum()
#             .sort_values(ascending=False)
#             .head(10)
#             .sort_values()
#         )

#     else:

#         top_items = pd.Series(dtype=float)

#     # --------------------------------------------------------
#     # PAYMENT
#     # --------------------------------------------------------

#     if "Payment" in filtered.columns:

#         payment_counts = (
#             filtered["Payment"]
#             .fillna("Unknown")
#             .replace("", "Unknown")
#             .value_counts()
#         )

#     else:

#         payment_counts = pd.Series(
#             dtype=float
#         )

#     # --------------------------------------------------------
#     # FIGURE
#     # --------------------------------------------------------

#     fig = plt.figure(
#         figsize=(20, 12),
#         facecolor="#F4F7FA",
#     )

#     gs = fig.add_gridspec(
#         12,
#         12,
#         left=0.025,
#         right=0.975,
#         top=0.94,
#         bottom=0.05,
#         hspace=1.0,
#         wspace=0.9,
#     )

#     # ========================================================
#     # TITLE
#     # ========================================================

#     fig.suptitle(
#         "BLINKIT PURCHASE ANALYSIS DASHBOARD",
#         fontsize=25,
#         fontweight="bold",
#         y=0.975,
#     )

#     # ========================================================
#     # KPI CARDS
#     # ========================================================

#     cards = [
#         (
#             "TOTAL SPEND",
#             format_money(total_spend),
#             "Across all invoices",
#         ),
#         (
#             "TOTAL QUANTITY",
#             f"{int(total_quantity):,}",
#             "Units Purchased",
#         ),
#         (
#             "TOTAL ITEM RECORDS",
#             f"{total_item_records:,}",
#             "Product Rows",
#         ),
#         (
#             "TOTAL INVOICES",
#             f"{total_invoices:,}",
#             "Orders",
#         ),
#         (
#             "DATE RANGE",
#             f"{start_date:%d %b} - {end_date:%d %b}",
#             f"{(end_date - start_date).days + 1} Days",
#         ),
#     ]

#     for i, (title, value, subtitle) in enumerate(cards):

#         ax = fig.add_axes(
#             [
#                 0.025 + i * 0.19,
#                 0.865,
#                 0.18,
#                 0.075,
#             ]
#         )

#         ax.axis("off")

#         box = FancyBboxPatch(
#             (0, 0),
#             1,
#             1,
#             boxstyle="round,pad=0.02,rounding_size=0.04",
#             linewidth=1.5,
#             edgecolor="#CCD5DD",
#             facecolor="white",
#             transform=ax.transAxes,
#         )

#         ax.add_patch(box)

#         ax.text(
#             0.5,
#             0.70,
#             title,
#             ha="center",
#             va="center",
#             fontsize=11,
#             fontweight="bold",
#         )

#         ax.text(
#             0.5,
#             0.42,
#             value,
#             ha="center",
#             va="center",
#             fontsize=19,
#             fontweight="bold",
#         )

#         ax.text(
#             0.5,
#             0.15,
#             subtitle,
#             ha="center",
#             va="center",
#             fontsize=8,
#         )

#     # ========================================================
#     # SPEND TREND
#     # ========================================================

#     ax1 = fig.add_subplot(
#         gs[2:6, 0:4]
#     )

#     bars = ax1.bar(
#         daily["Date"].astype(str),
#         daily["spend"],
#     )

#     ax1.set_title(
#         "SPEND TREND BY DATE (₹)",
#         fontsize=14,
#         fontweight="bold",
#     )

#     ax1.set_ylabel("₹")

#     # Only label every date when many dates exist
#     step = max(1, len(daily) // 12)

#     ax1.set_xticks(
#         range(0, len(daily), step)
#     )

#     ax1.set_xticklabels(
#         [
#             pd.Timestamp(daily.iloc[i]["Date"]).strftime("%d %b")
#             for i in range(0, len(daily), step)
#         ],
#         rotation=45,
#         ha="right",
#     )

#     for bar, value in zip(
#         bars,
#         daily["spend"],
#     ):

#         if value > 0:

#             ax1.text(
#                 bar.get_x() + bar.get_width() / 2,
#                 bar.get_height(),
#                 f"{value:,.0f}",
#                 ha="center",
#                 va="bottom",
#                 fontsize=8,
#                 rotation=0,
#             )

#     ax1.grid(
#         axis="y",
#         alpha=0.2,
#     )

#     # ========================================================
#     # QUANTITY TREND
#     # ========================================================

#     ax2 = fig.add_subplot(
#         gs[2:6, 4:8]
#     )

#     ax2.plot(
#         range(len(daily)),
#         daily["quantity"],
#         marker="o",
#         linewidth=2,
#     )

#     ax2.set_title(
#         "QUANTITY TREND BY DATE (Units)",
#         fontsize=14,
#         fontweight="bold",
#     )

#     ax2.set_ylabel("Units")

#     ax2.set_xticks(
#         range(0, len(daily), step)
#     )

#     ax2.set_xticklabels(
#         [
#             pd.Timestamp(daily.iloc[i]["Date"]).strftime("%d %b")
#             for i in range(0, len(daily), step)
#         ],
#         rotation=45,
#         ha="right",
#     )

#     for i, value in enumerate(
#         daily["quantity"]
#     ):

#         ax2.text(
#             i,
#             value + 0.5,
#             str(int(value)),
#             ha="center",
#             fontsize=8,
#         )

#     ax2.grid(
#         alpha=0.2,
#     )

#     # ========================================================
#     # TOP ITEMS
#     # ========================================================

#     ax3 = fig.add_subplot(
#         gs[2:6, 8:12]
#     )

#     if not top_items.empty:

#         ax3.barh(
#             top_items.index,
#             top_items.values,
#         )

#         for i, value in enumerate(
#             top_items.values
#         ):

#             ax3.text(
#                 value + max(top_items.values) * 0.01,
#                 i,
#                 str(int(value)),
#                 va="center",
#                 fontsize=9,
#             )

#         ax3.set_xlabel("Units")

#     ax3.set_title(
#         "QUANTITY BY ITEM (Top 10)",
#         fontsize=14,
#         fontweight="bold",
#     )

#     ax3.grid(
#         axis="x",
#         alpha=0.2,
#     )

#     # ========================================================
#     # SPEND SHARE
#     # ========================================================

#     ax4 = fig.add_subplot(
#         gs[6:10, 0:4]
#     )

#     # For long ranges use TOP dates rather than 35 slices.
#     spend_share = (
#         daily
#         .sort_values(
#             "spend",
#             ascending=False,
#         )
#         .head(8)
#         .copy()
#     )

#     if not spend_share.empty:

#         ax4.pie(
#             spend_share["spend"],
#             labels=[
#                 pd.Timestamp(d).strftime("%d %b")
#                 for d in spend_share["Date"]
#             ],
#             autopct="%1.1f%%",
#             startangle=90,
#             textprops={
#                 "fontsize": 8
#             },
#         )

#     ax4.set_title(
#         "TOP SPENDING DATES (Share %)",
#         fontsize=14,
#         fontweight="bold",
#     )

#     # ========================================================
#     # PAYMENT METHOD
#     # ========================================================

#     ax5 = fig.add_subplot(
#         gs[6:10, 4:8]
#     )

#     if not payment_counts.empty:

#         bars = ax5.bar(
#             payment_counts.index,
#             payment_counts.values,
#         )

#         for bar, value in zip(
#             bars,
#             payment_counts.values,
#         ):

#             ax5.text(
#                 bar.get_x()
#                 + bar.get_width() / 2,
#                 bar.get_height(),
#                 str(int(value)),
#                 ha="center",
#                 va="bottom",
#                 fontsize=10,
#             )

#         ax5.tick_params(
#             axis="x",
#             rotation=25,
#         )

#     ax5.set_title(
#         "ORDERS BY PAYMENT METHOD",
#         fontsize=14,
#         fontweight="bold",
#     )

#     ax5.set_ylabel("Number of Orders")

#     ax5.grid(
#         axis="y",
#         alpha=0.2,
#     )

#     # ========================================================
#     # KEY INSIGHTS
#     # ========================================================

#     ax6 = fig.add_subplot(
#         gs[6:10, 8:12]
#     )

#     ax6.axis("off")

#     ax6.set_title(
#         "KEY INSIGHTS",
#         fontsize=14,
#         fontweight="bold",
#         pad=10,
#     )

#     max_spend_date = pd.Timestamp(
#         max_spend_row["Date"]
#     ).strftime("%d %b %Y")

#     max_quantity_date = pd.Timestamp(
#         max_quantity_row["Date"]
#     ).strftime("%d %b %Y")

#     insight_text = (
#         f"Maximum spending:\n"
#         f"{max_spend_date}  —  {format_money(max_spend_row['spend'])}\n\n"

#         f"Maximum quantity:\n"
#         f"{max_quantity_date}  —  "
#         f"{int(max_quantity_row['quantity'])} units\n\n"

#         f"Average invoice value:\n"
#         f"{format_money(average_invoice)}\n\n"

#         f"Total savings / discount:\n"
#         f"{format_money(total_discount)}\n\n"

#         f"Total orders:\n"
#         f"{total_invoices}"
#     )

#     ax6.text(
#         0.05,
#         0.88,
#         insight_text,
#         transform=ax6.transAxes,
#         fontsize=12,
#         va="top",
#         linespacing=1.6,
#     )

#     # ========================================================
#     # BOTTOM KEY INSIGHT BAR
#     # ========================================================

#     ax7 = fig.add_axes(
#         [0.035, 0.015, 0.93, 0.055]
#     )

#     ax7.axis("off")

#     box = FancyBboxPatch(
#         (0, 0),
#         1,
#         1,
#         boxstyle="round,pad=0.01,rounding_size=0.03",
#         linewidth=1,
#         edgecolor="#D6DDE3",
#         facecolor="#FFF9E8",
#         transform=ax7.transAxes,
#     )

#     ax7.add_patch(box)

#     ax7.text(
#         0.02,
#         0.50,
#         "KEY INSIGHT:",
#         fontsize=11,
#         fontweight="bold",
#         va="center",
#     )

#     ax7.text(
#         0.13,
#         0.50,
#         (
#             f"Maximum spending was on "
#             f"{max_spend_date} "
#             f"({format_money(max_spend_row['spend'])}) "
#             f"while maximum quantity was purchased on "
#             f"{max_quantity_date} "
#             f"({int(max_quantity_row['quantity'])} units)."
#         ),
#         fontsize=10,
#         va="center",
#     )

#     # ========================================================
#     # SAVE
#     # ========================================================

#     dashboard_file = (
#         output_dir / "blinkit_purchase_dashboard.png"
#     )

#     plt.savefig(
#         dashboard_file,
#         dpi=180,
#         bbox_inches="tight",
#         facecolor=fig.get_facecolor(),
#     )

#     plt.close(fig)

#     # --------------------------------------------------------
#     # SAVE FILTERED DATA
#     # --------------------------------------------------------

#     filtered_file = (
#         output_dir / "filtered_orders.csv"
#     )

#     filtered.to_csv(
#         filtered_file,
#         index=False,
#     )

#     # Item summary
#     if not item_df.empty:

#         item_summary = (
#             item_df
#             .groupby("item")
#             .agg(
#                 quantity=("quantity", "sum"),
#                 order_count=("Order ID", "nunique"),
#             )
#             .sort_values(
#                 "quantity",
#                 ascending=False,
#             )
#         )

#         item_summary.to_csv(
#             output_dir / "item_summary.csv"
#         )

#     # Daily summary
#     daily.to_csv(
#         output_dir / "daily_summary.csv",
#         index=False,
#     )

#     # --------------------------------------------------------
#     # PRINT RESULT
#     # --------------------------------------------------------

#     print("\n")
#     print("=" * 70)
#     print("🎉 BLINKIT PURCHASE DASHBOARD CREATED")
#     print("=" * 70)

#     print(f"📅 Date range       : {start_date:%d %b %Y} → {end_date:%d %b %Y}")
#     print(f"🧾 Total invoices   : {total_invoices:,}")
#     print(f"💰 Total spend      : {format_money(total_spend)}")
#     print(f"📦 Total quantity   : {int(total_quantity):,}")
#     print(f"🛒 Item records     : {total_item_records:,}")
#     print(f"💸 Total discount   : {format_money(total_discount)}")
#     print(f"📊 Average invoice  : {format_money(average_invoice)}")

#     print("\n📁 Output:")
#     print(f"   {dashboard_file.resolve()}")

#     print("\n📄 Supporting files:")
#     print(f"   {filtered_file.resolve()}")
#     print(
#         f"   {(output_dir / 'daily_summary.csv').resolve()}"
#     )

#     if not item_df.empty:
#         print(
#             f"   {(output_dir / 'item_summary.csv').resolve()}"
#         )

#     print("\n" + "=" * 70)


# # ============================================================
# # MAIN
# # ============================================================

# def main():

#     parser = argparse.ArgumentParser(
#         description="Create Blinkit purchase analysis dashboard."
#     )

#     parser.add_argument(
#         "start_date",
#         help="Start date: YYYY-MM-DD",
#     )

#     parser.add_argument(
#         "end_date",
#         help="End date: YYYY-MM-DD",
#     )

#     parser.add_argument(
#         "--csv",
#         default=str(CSV_FILE),
#         help="Blinkit order details CSV",
#     )

#     args = parser.parse_args()

#     try:

#         start_date = pd.Timestamp(
#             args.start_date
#         ).normalize()

#         end_date = pd.Timestamp(
#             args.end_date
#         ).normalize()

#     except Exception:

#         raise SystemExit(
#             "❌ Date must be YYYY-MM-DD"
#         )

#     if start_date > end_date:

#         raise SystemExit(
#             "❌ Start date cannot be after end date."
#         )

#     csv_file = Path(args.csv)

#     # --------------------------------------------------------
#     # LOAD
#     # --------------------------------------------------------

#     df = load_data(csv_file)

#     # --------------------------------------------------------
#     # FILTER
#     # --------------------------------------------------------

#     filtered = df[
#         (df["Placed"] >= start_date)
#         &
#         (
#             df["Placed"]
#             < end_date + pd.Timedelta(days=1)
#         )
#     ].copy()

#     if filtered.empty:

#         print("\n❌ No orders found.")
#         print(
#             f"Requested range: "
#             f"{start_date:%Y-%m-%d} → "
#             f"{end_date:%Y-%m-%d}"
#         )

#         if not df.empty:

#             print(
#                 "\n📆 Available data:"
#             )

#             print(
#                 f"   {df['Placed'].min()}"
#             )

#             print(
#                 f"   → {df['Placed'].max()}"
#             )

#         return

#     # --------------------------------------------------------
#     # OUTPUT DIRECTORY
#     # --------------------------------------------------------

#     output_dir = Path(__file__).with_name(
#         f"chart_"
#         f"{start_date:%Y%m%d}_"
#         f"{end_date:%Y%m%d}"
#     )

#     # --------------------------------------------------------
#     # CREATE
#     # --------------------------------------------------------

#     create_dashboard(
#         filtered,
#         start_date,
#         end_date,
#         output_dir,
#     )


# if __name__ == "__main__":
#     main()


#!/usr/bin/env python3

import argparse
import re
from pathlib import Path

import pandas as pd
import matplotlib.pyplot as plt


CSV_FILE = Path(__file__).with_name("blinkit_order_details.csv")


# ============================================================
# HELPERS
# ============================================================

def money_to_float(series):
    return pd.to_numeric(
        series.astype(str)
        .str.replace("₹", "", regex=False)
        .str.replace("Rs.", "", regex=False)
        .str.replace("Rs", "", regex=False)
        .str.replace(",", "", regex=False)
        .str.replace(r"[^0-9.\-]", "", regex=True),
        errors="coerce",
    )


def parse_blinkit_date(value):
    """
    Handles Blinkit values such as:
      placed on Mon, 17 Aug'26, 3:04 PM
      placed on today, 9:41 AM
      placed on yesterday, 8:30 PM

    For 'today'/'yesterday', the year/date cannot be recovered from
    the string alone, so those rows are resolved using the file's
    modification date/current date.
    """
    if pd.isna(value):
        return pd.NaT

    text = str(value).strip()
    text = re.sub(r"^\s*placed\s+(?:on\s+)?", "", text, flags=re.I).strip()

    # Normal Blinkit historical format:
    # Mon, 17 Aug'26, 3:04 PM
    m = re.search(
        r"(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun),?\s*"
        r"(\d{1,2})\s+([A-Za-z]{3})['’](\d{2}),?\s*"
        r"(\d{1,2}:\d{2}\s*[AP]M)",
        text,
        flags=re.I,
    )

    if m:
        day, month, year, time = m.groups()
        parsed = pd.to_datetime(
            f"{day} {month} 20{year} {time}",
            format="%d %b %Y %I:%M %p",
            errors="coerce",
        )
        return parsed

    # Also support formats without weekday.
    m = re.search(
        r"(\d{1,2})\s+([A-Za-z]{3})['’]?(\d{2,4}),?\s*"
        r"(\d{1,2}:\d{2}\s*[AP]M)",
        text,
        flags=re.I,
    )

    if m:
        day, month, year, time = m.groups()
        year = int(year)
        if year < 100:
            year += 2000

        return pd.to_datetime(
            f"{day} {month} {year} {time}",
            format="%d %b %Y %I:%M %p",
            errors="coerce",
        )

    # Today / yesterday.
    now = pd.Timestamp.now()

    m = re.search(
        r"\b(today|yesterday)\b\s*,?\s*(\d{1,2}:\d{2}\s*[AP]M)",
        text,
        flags=re.I,
    )

    if m:
        relative, time = m.groups()
        base = now.normalize()

        if relative.lower() == "yesterday":
            base -= pd.Timedelta(days=1)

        parsed_time = pd.to_datetime(time, format="%I:%M %p", errors="coerce")

        if pd.isna(parsed_time):
            return pd.NaT

        return base + pd.Timedelta(
            hours=parsed_time.hour,
            minutes=parsed_time.minute,
        )

    # Last fallback.
    return pd.to_datetime(text, errors="coerce")


def extract_product_quantities(items_text):
    """
    Extract product + quantity from Blinkit Items text.

    Example:
      Amul Taaza Toned Milk | 1 ltr x 10 |
      Gyan Classic Pasteurised Salted Butter | 500 g x 1 |

    Returns:
      [(product, quantity), ...]
    """
    if pd.isna(items_text):
        return []

    text = str(items_text).replace("\n", " | ")
    parts = [p.strip() for p in text.split("|") if p.strip()]

    results = []

    i = 0
    while i < len(parts):
        part = parts[i]

        # Ignore non-product metadata.
        if re.search(
            r"^(?:free|order id|payment|delivery|discount|total|bill total)",
            part,
            re.I,
        ):
            i += 1
            continue

        # Quantity may be in the next pipe-separated segment:
        # Product | 1 ltr x 10
        if i + 1 < len(parts):
            qmatch = re.search(r"\bx\s*(\d+)\s*$", parts[i + 1], re.I)

            if qmatch:
                qty = int(qmatch.group(1))
                results.append((part, qty))
                i += 2
                continue

        # Or quantity may already be inside the same segment.
        qmatch = re.search(r"\bx\s*(\d+)\s*$", part, re.I)

        if qmatch:
            qty = int(qmatch.group(1))
            product = re.sub(r"\s*\bx\s*\d+\s*$", "", part, flags=re.I)
            results.append((product.strip(), qty))

        i += 1

    return results


def load_data(csv_file):
    if not csv_file.exists():
        raise FileNotFoundError(f"CSV not found: {csv_file}")

    df = pd.read_csv(csv_file)

    if "Placed" not in df.columns:
        raise ValueError(
            "CSV does not contain a 'Placed' column.\n"
            f"Columns found: {list(df.columns)}"
        )

    # IMPORTANT:
    # Do not use pd.to_datetime directly on Blinkit's
    # "placed on Mon, 17 Aug'26, 3:04 PM" format.
    df["Placed"] = df["Placed"].apply(parse_blinkit_date)

    for col in [
        "MRP",
        "Product Discount",
        "Item Total",
        "Delivery Charges",
        "Bill Total",
    ]:
        if col in df.columns:
            df[col] = money_to_float(df[col])

    df = df.dropna(subset=["Placed"]).copy()

    return df


# ============================================================
# INDIVIDUAL CHARTS
# ============================================================

def save_spend_trend(df, output_dir):
    daily = df.groupby("Date")["Bill Total"].sum().sort_index()

    fig, ax = plt.subplots(figsize=(12, 7))
    bars = ax.bar(
        daily.index.strftime("%d %b"),
        daily.values,
    )

    ax.set_title("SPEND TREND BY DATE (₹)", fontsize=18, fontweight="bold")
    ax.set_xlabel("Date")
    ax.set_ylabel("Spend (₹)")
    ax.grid(axis="y", alpha=0.25)

    for bar, value in zip(bars, daily.values):
        ax.text(
            bar.get_x() + bar.get_width() / 2,
            bar.get_height(),
            f"₹{value:,.0f}",
            ha="center",
            va="bottom",
            fontsize=10,
            fontweight="bold",
        )

    fig.tight_layout()
    fig.savefig(output_dir / "01_spend_trend_by_date.png", dpi=180, bbox_inches="tight")
    plt.close(fig)


def save_quantity_trend(df, output_dir):
    quantity_by_date = {}

    for _, row in df.iterrows():
        products = extract_product_quantities(row.get("Items", ""))

        qty = sum(q for _, q in products)

        # If quantity could not be extracted, count one item/order.
        if qty == 0:
            qty = 1

        date = row["Date"]
        quantity_by_date[date] = quantity_by_date.get(date, 0) + qty

    daily = pd.Series(quantity_by_date).sort_index()

    fig, ax = plt.subplots(figsize=(12, 7))

    ax.plot(
        range(len(daily)),
        daily.values,
        marker="o",
        linewidth=2.5,
    )

    ax.set_xticks(range(len(daily)))
    ax.set_xticklabels(
        [d.strftime("%d %b") for d in daily.index],
        rotation=45,
        ha="right",
    )

    ax.set_title(
        "QUANTITY TREND BY DATE (Units)",
        fontsize=18,
        fontweight="bold",
    )
    ax.set_xlabel("Date")
    ax.set_ylabel("Units")
    ax.grid(True, alpha=0.25)

    for x, value in enumerate(daily.values):
        ax.annotate(
            str(int(value)),
            (x, value),
            xytext=(0, 8),
            textcoords="offset points",
            ha="center",
            fontweight="bold",
        )

    fig.tight_layout()
    fig.savefig(output_dir / "02_quantity_trend_by_date.png", dpi=180, bbox_inches="tight")
    plt.close(fig)


def save_top_items(df, output_dir):
    product_qty = {}

    for _, row in df.iterrows():
        for product, qty in extract_product_quantities(row.get("Items", "")):
            product_qty[product] = product_qty.get(product, 0) + qty

    if not product_qty:
        return

    top = (
        pd.Series(product_qty)
        .sort_values(ascending=False)
        .head(10)
        .sort_values()
    )

    fig_height = max(6, len(top) * 0.55)

    fig, ax = plt.subplots(figsize=(12, fig_height))

    bars = ax.barh(
        top.index,
        top.values,
    )

    ax.set_title(
        "QUANTITY BY ITEM (Top 10)",
        fontsize=18,
        fontweight="bold",
    )
    ax.set_xlabel("Units")
    ax.grid(axis="x", alpha=0.25)

    for bar, value in zip(bars, top.values):
        ax.text(
            bar.get_width() + max(top.values) * 0.01,
            bar.get_y() + bar.get_height() / 2,
            f"{int(value)}",
            va="center",
            fontweight="bold",
        )

    fig.tight_layout()
    fig.savefig(output_dir / "03_quantity_by_item_top10.png", dpi=180, bbox_inches="tight")
    plt.close(fig)


def save_spend_share(df, output_dir):
    daily = df.groupby("Date")["Bill Total"].sum().sort_values(ascending=False)

    # Only show top 10 dates to keep the chart readable.
    top = daily.head(10)

    fig, ax = plt.subplots(figsize=(10, 8))

    wedges, _, _ = ax.pie(
        top.values,
        autopct="%1.1f%%",
        startangle=90,
        pctdistance=0.75,
    )

    ax.set_title(
        "SPEND BY DATE (Share %)",
        fontsize=18,
        fontweight="bold",
    )

    labels = [
        f"{date.strftime('%d %b')} : ₹{value:,.0f}"
        for date, value in top.items()
    ]

    ax.legend(
        wedges,
        labels,
        title="Top spending dates",
        loc="center left",
        bbox_to_anchor=(1, 0.5),
    )

    fig.tight_layout()
    fig.savefig(output_dir / "04_spend_by_date_share.png", dpi=180, bbox_inches="tight")
    plt.close(fig)


def save_payment_method(df, output_dir):
    if "Payment" not in df.columns:
        return

    payment = (
        df["Payment"]
        .fillna("Unknown")
        .replace("", "Unknown")
        .value_counts()
    )

    fig, ax = plt.subplots(figsize=(10, 7))

    bars = ax.bar(payment.index, payment.values)

    ax.set_title(
        "ORDERS BY PAYMENT METHOD",
        fontsize=18,
        fontweight="bold",
    )
    ax.set_xlabel("Payment Method")
    ax.set_ylabel("Number of Orders")
    ax.tick_params(axis="x", rotation=25)
    ax.grid(axis="y", alpha=0.25)

    for bar, value in zip(bars, payment.values):
        ax.text(
            bar.get_x() + bar.get_width() / 2,
            bar.get_height(),
            str(int(value)),
            ha="center",
            va="bottom",
            fontweight="bold",
        )

    fig.tight_layout()
    fig.savefig(output_dir / "05_orders_by_payment_method.png", dpi=180, bbox_inches="tight")
    plt.close(fig)


def save_daily_savings(df, output_dir):
    if "Product Discount" not in df.columns:
        return

    discount = (
        df.groupby("Date")["Product Discount"]
        .sum()
        .abs()
        .sort_index()
    )

    fig, ax = plt.subplots(figsize=(12, 7))

    bars = ax.bar(
        discount.index.strftime("%d %b"),
        discount.values,
    )

    ax.set_title(
        "SAVINGS / DISCOUNT BY DATE (₹)",
        fontsize=18,
        fontweight="bold",
    )
    ax.set_xlabel("Date")
    ax.set_ylabel("Savings (₹)")
    ax.tick_params(axis="x", rotation=45)
    ax.grid(axis="y", alpha=0.25)

    for bar, value in zip(bars, discount.values):
        if value > 0:
            ax.text(
                bar.get_x() + bar.get_width() / 2,
                bar.get_height(),
                f"₹{value:,.0f}",
                ha="center",
                va="bottom",
                fontsize=9,
            )

    fig.tight_layout()
    fig.savefig(output_dir / "06_savings_by_date.png", dpi=180, bbox_inches="tight")
    plt.close(fig)


def save_key_insights(df, output_dir):
    daily_spend = df.groupby("Date")["Bill Total"].sum()
    max_spend_date = daily_spend.idxmax()
    max_spend = daily_spend.max()

    daily_qty = {}

    for _, row in df.iterrows():
        qty = sum(
            q for _, q in extract_product_quantities(row.get("Items", ""))
        )

        if qty == 0:
            qty = 1

        daily_qty[row["Date"]] = daily_qty.get(row["Date"], 0) + qty

    daily_qty = pd.Series(daily_qty)

    max_qty_date = daily_qty.idxmax()
    max_qty = daily_qty.max()

    total_spend = df["Bill Total"].sum()
    avg_invoice = df["Bill Total"].mean()

    if "Product Discount" in df.columns:
        total_discount = df["Product Discount"].abs().sum()
    else:
        total_discount = 0

    fig, ax = plt.subplots(figsize=(10, 7))
    ax.axis("off")

    ax.set_title(
        "KEY INSIGHTS",
        fontsize=20,
        fontweight="bold",
        pad=20,
    )

    lines = [
        f"Maximum spending:\n{max_spend_date.strftime('%d %b %Y')}  —  ₹{max_spend:,.0f}",
        "",
        f"Maximum quantity:\n{max_qty_date.strftime('%d %b %Y')}  —  {int(max_qty)} units",
        "",
        f"Average invoice value:\n₹{avg_invoice:,.0f}",
        "",
        f"Total savings / discount:\n₹{total_discount:,.0f}",
        "",
        f"Total spend:\n₹{total_spend:,.0f}",
        "",
        f"Total orders:\n{len(df)}",
    ]

    ax.text(
        0.05,
        0.92,
        "\n".join(lines),
        transform=ax.transAxes,
        va="top",
        fontsize=15,
        linespacing=1.6,
    )

    fig.tight_layout()
    fig.savefig(output_dir / "07_key_insights.png", dpi=180, bbox_inches="tight")
    plt.close(fig)


# ============================================================
# MAIN
# ============================================================

def make_charts(df, start_date, end_date, output_dir):

    output_dir.mkdir(parents=True, exist_ok=True)

    start = pd.Timestamp(start_date).normalize()
    end = pd.Timestamp(end_date).normalize() + pd.Timedelta(days=1)

    filtered = df[
        (df["Placed"] >= start) &
        (df["Placed"] < end)
    ].copy()

    if filtered.empty:
        print()
        print(f"❌ No orders found between {start_date} and {end_date}.")
        print()
        print("Available parsed dates:")
        if not df.empty:
            print(
                df["Placed"]
                .sort_values()
                .dt.strftime("%Y-%m-%d %H:%M")
                .to_string(index=False)
            )
        return

    filtered["Date"] = filtered["Placed"].dt.normalize()

    print()
    print("=" * 70)
    print("BLINKIT PURCHASE ANALYSIS")
    print("=" * 70)
    print(f"Date range : {start_date} → {end_date}")
    print(f"Orders     : {len(filtered)}")
    print(f"Spend      : ₹{filtered['Bill Total'].sum():,.0f}")

    if "Product Discount" in filtered.columns:
        print(
            f"Savings    : ₹{filtered['Product Discount'].abs().sum():,.0f}"
        )

    print("=" * 70)

    # Generate EACH chart as a separate PNG.
    save_spend_trend(filtered, output_dir)
    save_quantity_trend(filtered, output_dir)
    save_top_items(filtered, output_dir)
    save_spend_share(filtered, output_dir)
    save_payment_method(filtered, output_dir)
    save_daily_savings(filtered, output_dir)
    save_key_insights(filtered, output_dir)

    filtered.to_csv(
        output_dir / "filtered_orders.csv",
        index=False,
    )

    print()
    print("✅ SEPARATE CHART IMAGES CREATED")
    print("-" * 70)

    for file in sorted(output_dir.glob("*.png")):
        print(f"📊 {file.name}")

    print()
    print(f"📁 Folder:")
    print(output_dir.resolve())


def main():

    parser = argparse.ArgumentParser(
        description="Create separate Blinkit analysis chart images."
    )

    parser.add_argument(
        "start_date",
        help="Start date, e.g. 2026-07-01",
    )

    parser.add_argument(
        "end_date",
        help="End date, e.g. 2026-08-19",
    )

    parser.add_argument(
        "--csv",
        default=str(CSV_FILE),
        help="Blinkit order details CSV",
    )

    args = parser.parse_args()

    try:
        start = pd.Timestamp(args.start_date)
        end = pd.Timestamp(args.end_date)
    except Exception:
        raise SystemExit(
            "❌ Date must be in YYYY-MM-DD format."
        )

    if start > end:
        raise SystemExit(
            "❌ Start date cannot be after end date."
        )

    csv_file = Path(args.csv)

    print()
    print("📄 Loading:")
    print(csv_file.resolve())

    df = load_data(csv_file)

    print(f"📦 Rows loaded: {len(df)}")

    output_dir = Path(__file__).with_name(
        f"chart_{start.strftime('%Y%m%d')}_{end.strftime('%Y%m%d')}"
    )

    make_charts(
        df,
        start.strftime("%Y-%m-%d"),
        end.strftime("%Y-%m-%d"),
        output_dir,
    )


if __name__ == "__main__":
    main()