# Office_Supplies

## Fruit spreadsheet import

Fruit imports save all new dates together. Matching saved entries are left unchanged,
including their payment status; re-importing the same sheet does not add them again.
If an existing date has different items, the import stops without changing the database.
Previously saved duplicate entries are not removed automatically.

The dashboard's pending bills use the fruit register for fruit purchases and the
expense ledger for other bills. Old fruit ledger entries are retained for history
but are not counted again. Mark fruit purchases paid in the register to update
their pending status. Older ledger entries without a register link retain their
original status. Vendor payments recorded separately are not allocated to individual bills.
Vendor fruit balances, statements and generated bills also use the saved fruit
register, not historical ledger copies or browser-cached fruit entries. Manual
vendor transactions and separately recorded payments remain part of the vendor balance.

## Order sync

A sync only adds orders that are not in the database yet, within the chosen date range
(1 June 2026 until today). Saved records are never updated or deleted, so a later
refund or correction at the shop must be edited in the ledger by hand. Extraction
errors leave the database unchanged.

There are two ways to sync:

| Where the app runs | Use |
| --- | --- |
| Vercel (or anywhere hosted) | The **Tranzita Sync** browser extension in `extension/` |
| Your own PC (`npm run dev`) | The sync buttons in the app (needs Python and Chrome), or the extension |

## Deploy to Vercel

1. Push the project to GitHub and import it in Vercel.
2. Add these environment variables in Vercel: `DATABASE_URL` (the Neon **pooled**
   connection string) and `IMPORT_SECRET` (a long random value).
3. Deploy. Run `npx prisma db push` from your PC whenever `prisma/schema.prisma` changes.

The app has no access protection: anyone who knows the address can open and edit the data.
Keep the address private, or turn on Vercel's Deployment Protection. Protected
(preview) addresses also block the extension, so give it the public production address.
Firebase-only transactions, vendors and activity logs are not migrated to SQL and
are no longer displayed. Removing the integration does not delete remote Firebase data.

## Browser extension

Install (Chrome or Edge, once):

Download it from the app (**Sources → Sync Extension**, or `/extension`) and extract the zip.
The download is made from the `extension/` folder when the app is built. On the PC that has the
project, you can use the folder directly instead.

1. Open `chrome://extensions` (Edge: `edge://extensions`).
2. Turn on **Developer mode**.
3. Click **Load unpacked** and choose the extracted folder (or this project's `extension` folder).
4. Pin **Tranzita Sync** to the toolbar.

Use:

1. Click the extension icon. A sync page opens.
2. Enter your app address (`https://your-app.vercel.app`) and the import key (the
   `IMPORT_SECRET` value), then **Test connection**.
3. For the first run, tick **Preview only**: orders are read and counted, nothing changes.
4. Click **Sync Blinkit** or **Sync Amazon**. Log in to the shop in the window that
   opens if asked. Keep that window visible and the sync page open.

If some orders fail, nothing is uploaded. Click sync again within 24 hours and only
the failed orders are read again. After editing files in `extension/`, press the
reload button on the extensions page.

## Tests

```
node --test tests/vendor-balance.test.cjs
node --test tests/sync-replacement.test.cjs tests/extension-parse.test.mjs
node --test tests/pending-bills.test.cjs tests/fruit-payment.test.cjs
python tests/test_item_lines.py
```
