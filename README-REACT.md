# HassanFX Journal — React version

26 Dec 2026 ko site React (Vite) me rebuild hui, soft premium theme, bina animations ke.

- Live site root `index.html` + `assets/` se chalti hai (GitHub Pages).
- React source `react-app/` me hai. Dobara build: `cd react-app && npm install && npm run build`,
  phir `dist/index.html` aur `dist/assets/*` repo root me copy karo, `sw.js` me cache naam/assets update karo.
- Data wahi purani localStorage keys par hai (crt_journal_entries, midnight_journal_entries,
  morning_journal_entries, msfib_journal_entries, asia_fvg_journal_entries, discipline_notes,
  hassanfx_compact_nav) — purani entries aur purana backup JSON dono chalte hain.
- Purani (vanilla) site ka poora code ZIP backup me Hassan ke paas hai
  (HassanFX-Purana-Code-Backup.zip); repo se purani files hata di gayi hain.
  Wapas jaana ho to zip wala code repo root me daal do.
