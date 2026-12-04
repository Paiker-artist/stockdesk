# Stockdesk

Simple offline inventory + billing for a sanitary and hardware shop. Derived from [KasirGratisan / FreeKasir](https://github.com/jipraks/kasirgratisan) (MIT).

Four big tabs:

- **Sell** — tap an item, discount, **Make bill** (stock goes down)
- **Stock** — add pipes, fittings, sanitary items, photos, **Add stock**
- **Bills** — reprint today’s bills
- **Alerts** — low / out of stock, this month’s sales, custom date report, JSON backup

Money is **Rs (PKR)**. Labels are basic English.

## PC, no internet

**Windows (shop PC with nothing installed):** copy the folder onto the computer, then double-click `Start-Stockdesk.bat`. First run needs internet. If Windows asks for permission, click **Yes**. The script installs Node.js, downloads shop files, then opens `http://127.0.0.1:4173`. Keep the black window open. Later runs work without internet.

**Linux / Mac:**

```bash
npm install
npm run build
bash scripts/start-offline.sh
```

After first load it works as a PWA (Install app). Data stays in this browser’s IndexedDB. Use **Alerts → Save backup** and copy the JSON file to a USB stick.

## Develop

```bash
npm install
npm run dev
```

## Later (online / phone)

Host the `dist/` folder. Same PWA can be installed on a phone. Each device has its own data until a sync layer is added.
