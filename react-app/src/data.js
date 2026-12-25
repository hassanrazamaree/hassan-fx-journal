// Data layer — purani site ke bilkul wahi localStorage keys aur entry format.
// Isi liye purani entries React version me waisi hi dikhti hain.
export const SESSIONS = ['London', 'New York', 'Asia'];
export const PAIRS = ['XAUUSD', 'EURUSD', 'GBPUSD'];
export const RESULTS = ['TP2 Hit', 'TP1 Hit', 'Breakeven', 'SL Hit', 'No Trade'];
export const CRT_PURGE = [
  '1 PM (Winter)', '4 PM (Winter)', '7 PM (Winter)', '8 PM (Winter)', '6 AM (Winter)', '7 AM (Winter)',
  '12 PM (Summer)', '3 PM (Summer)', '6 PM (Summer)', '7 PM (Summer)', '5 AM (Summer)', '6 AM (Summer)',
];
export const CRT_KEYLEVELS = ['OB', 'FVG', 'Old High', 'Old Low', 'None'];
export const CRT_CHECKS = [
  ['keyLevelTha', 'Key level tha?'], ['strong', 'Candle strong thi?'], ['tbs', 'TBS hua?'],
  ['aPlus', 'A+ TBS tha? (2–6 candles)'], ['model1', 'Model #1 bana?'], ['entryTaken', 'Entry li?'],
];

export const STRATS = [
  {
    id: 'crt', name: 'CRT', short: 'CRT', key: 'crt_journal_entries', color: '#5fbf8f', crt: true,
    rules: [
      ['Marking', 'Purge hour par pichli 1H candle mark karo — High, Low, 50%. Candle moti body wali ho, weak candle skip.'],
      ['Purge hours (Pakistan) — Winter (November se March)', '1 PM · 4 PM · 7 PM · 8 PM · 6 AM · 7 AM'],
      ['Purge hours (Pakistan) — Summer (March se November)', '12 PM · 3 PM · 6 PM · 7 PM · 5 AM · 6 AM'],
      ['DST note', 'America me ghari March ke dusre Sunday ko ek ghanta aage aur November ke pehle Sunday ko ek ghanta peeche hoti hai (DST), is liye purge hours summer me ek ghanta pehle aa jate hain.'],
      ['Key level lazmi', 'OB / FVG / Old High / Old Low. No key level, no trade.'],
      ['TBS', 'M1/M3 par pehli candle jo body close se CRT High/Low paar kare. Sirf wick jaye to TWS hai, kamzor, entry nahi.'],
      ['Model #1', 'Agli candle TBS ko eat karke wapas andar close kare. Entry usi close par.'],
      ['Targets', 'TP1 = 50% (aadha profit + breakeven), TP2 = opposite CRT side. SL = extreme ke paar.'],
      ['A+ TBS', 'TBS se pehle 2–6 candles hon to setup A+ hai.'],
    ],
  },
  {
    id: 'midnight', name: 'Midnight Range Breakout', short: 'Midnight Range', key: 'midnight_journal_entries', color: '#9a86c8',
    checklist: ['Range mark kiya', 'H4 bias match', 'M15 breakout close', 'FVG bana', 'Retest hua', 'M5 confirmation', 'Entry li'],
    rules: [
      ['Market', 'XAUUSD · Timezone Pakistan (UTC+5).'],
      ['Range', 'Raat 1 AM – 4 AM. Range High = in candles ka highest high, Range Low = lowest low.'],
      ['Bias', 'H4 se directional bias lo. M15 par breakout confirmation — candle close range ke bahar ho.'],
      ['Entry', 'Sirf breakout par entry nahi. Breakout → FVG bane → FVG retest → confirmation (M5 rejection ya engulfing) → phir entry.'],
      ['Retest na mile to trade chase nahi karna', ''],
      ['SL', 'FVG ke paar. Exact SL buffer aur fixed RR abhi tay nahi.'],
      ['Forward testing', '100 valid trades target. Har setup journal me likho, random/revenge trade nahi, weekly review karo.'],
      ['Abhi tay nahi', 'exact SL buffer, fixed RR, max trades per day.'],
    ],
  },
  {
    id: 'morning', name: 'Morning Range Breakout', short: 'Morning Range', key: 'morning_journal_entries', color: '#d9a94a',
    checklist: ['Range mark kiya', 'M15 breakout close', 'FVG bana', 'Retest hua', 'SL $20 ke andar', 'Entry li'],
    models: ['A — FVG boundary limit', 'B — FVG midpoint limit', 'C — FVG touch + confirmation'],
    rules: [
      ['Market', 'XAUUSD · Pakistan time (UTC+5).'],
      ['Range', 'Subah 9 AM – 12 PM, H1 ki 3 candles (9–10, 10–11, 11–12). Range High = teeno ka highest high, Range Low = lowest low.'],
      ['Breakout', 'M15 candle ka close range ke bahar ho. Sirf wick breakout valid nahi.'],
      ['Entry', 'Breakout ke baad directional FVG bane, retest ka wait karo. Retest ke baghair entry nahi.'],
      ['Entry models', 'A = FVG boundary limit · B = FVG midpoint limit · C = FVG touch + rejection/engulfing confirmation.'],
      ['SL', 'FVG ke beyond + $2 buffer. Max SL distance $20 — zyada ho to trade skip.'],
      ['TP', '1:3 RR.'],
      ['Testing', '100 trades target · roz max 3 trades · daily loss limit 3% · A+ setups only · weekly + monthly review.'],
      ['Note', 'Morning aur Midnight alag setups hain, mix nahi karne.'],
    ],
  },
  {
    id: 'msfib', name: 'MS Fib 0.618 + FVG', short: 'MS Fib', key: 'msfib_journal_entries', color: '#6fa8c9',
    checklist: ['Healthy move pehchana', 'Fib draw kiya', 'Golden Zone mark', 'Unfilled FVG hai', 'FVG zone me overlap', 'Price zone me aaya', 'Entry li'],
    rules: [
      ['Core', 'Healthy Market Structure move + Fibonacci Golden Zone (0.5–0.618) + unfilled FVG confluence.'],
      ['Healthy move', 'Market structure ke direction me healthy impulse move pehchano — strong momentum, decisive candles, choppy na ho. Move ka High aur Low mark karo.'],
      ['Fib draw', 'BUY me Low se High, SELL me High se Low.'],
      ['Golden Zone', '0.50 se 0.618. Price ke is zone me retrace ka wait karo.'],
      ['FVG confluence', 'Impulse move ke andar ka unfilled FVG pehchano. FVG Golden Zone ke andar/overlap ho to confluence hai, setup mazboot hota hai.'],
      ['Direction', 'BUY = bullish move ka remaining bullish FVG + Golden Zone. SELL = bearish move ka bearish FVG + Golden Zone.'],
      ['Abhi tay nahi', 'structure/FVG timeframe, entry touch par ya confirmation ke baad, SL/TP rules.'],
      ['Note', 'Sirf overlap se high probability sabit nahi hoti — 100-trade testing se validate hoga.'],
    ],
  },
  {
    id: 'asiafvg', name: 'Asia Session FVG', short: 'Asia Session', key: 'asia_fvg_journal_entries', color: '#c97b8a',
    checklist: ['1H structure FVG mila', 'Price FVG me aaya/tap hua', 'Model #1 engulf bana', 'Entry li'],
    rules: [
      ['1H FVG', '1H par market structure ke hisab se FVG mile — structure ki direction me.'],
      ['5 minute par shift', 'FVG mil jaye to 5 minute timeframe par shift ho jao.'],
      ['FVG tap', 'Price ke us FVG me aane ka wait karo, FVG me tap ho.'],
      ['Model #1', 'Tap wali candle ko agli candle, ya 2–3 candle baad wali candle, eat/engulf kare — yehi Model #1 hai.'],
      ['Entry', 'Model #1 ban jaye to entry karni hai.'],
      ['Target', '1:2 RR.'],
      ['SL', 'FVG ke wick par.'],
    ],
  },
];

export function loadEntries(key) {
  try { const a = JSON.parse(localStorage.getItem(key)); return Array.isArray(a) ? a : []; }
  catch { return []; }
}
export function saveEntries(key, arr) {
  try { localStorage.setItem(key, JSON.stringify(arr)); }
  catch {
    alert('Save nahi hua — browser storage bhar gaya hai (screenshots zyada hain). Backup download karke purani entries saaf karo.');
    throw new Error('storage full');
  }
}

export const isWin = (e) => e.result === 'TP1 Hit' || e.result === 'TP2 Hit';
export const isLoss = (e) => e.result === 'SL Hit';

// RR — purani site wala hi hisab: TP2 ho to RR TP2 se, warna TP1 se.
export function calcRR(dir, entry, sl, tp) {
  const e = parseFloat(entry), s = parseFloat(sl), t = parseFloat(tp);
  if (!isFinite(e) || !isFinite(s) || !isFinite(t)) return null;
  const risk = dir === 'Sell' ? s - e : e - s;
  const reward = dir === 'Sell' ? e - t : t - e;
  if (risk <= 0 || reward <= 0) return null;
  return Math.round((reward / risk) * 100) / 100;
}
export function entryRR(e) {
  if (!e) return null;
  if (isFinite(parseFloat(e.rr))) return parseFloat(e.rr);
  const r2 = calcRR(e.dir, e.entry, e.sl, e.tp2);
  return r2 !== null ? r2 : calcRR(e.dir, e.entry, e.sl, e.tp1);
}
export function entryRR1(e) {
  if (!e) return null;
  if (isFinite(parseFloat(e.rr1))) return parseFloat(e.rr1);
  return calcRR(e.dir, e.entry, e.sl, e.tp1);
}
export const rrText = (rr) => (rr === null || rr === undefined ? '—' : '1:' + Math.round(rr * 100) / 100);

export function statOf(arr) {
  const trades = arr.filter((e) => e.result && e.result !== 'No Trade');
  const wins = trades.filter(isWin).length;
  const losses = trades.filter(isLoss).length;
  const be = trades.filter((e) => e.result === 'Breakeven').length;
  const d = wins + losses;
  const rrVals = arr
    .filter((e) => ('entryTaken' in e ? e.entryTaken : e.result && e.result !== 'No Trade'))
    .map(entryRR).filter((v) => v !== null && isFinite(v));
  return {
    setups: arr.length, trades: trades.length, wins, losses, be,
    wr: d ? Math.round((wins / d) * 100) : null, wrFrac: d ? wins / d : 0,
    avgRR: rrVals.length ? Math.round((rrVals.reduce((a, b) => a + b, 0) / rrVals.length) * 100) / 100 : null,
  };
}

export function qualityOf(strat, arr) {
  return arr.filter((e) => strat.crt
    ? !!e.aPlus
    : Array.isArray(e.checks) && e.checks.length > 0 && e.checks.every(Boolean)).length;
}

export const pktNow = () => new Date(Date.now() + 5 * 3600000);
export const pktToday = () => pktNow().toISOString().slice(0, 10);

export function periods() {
  const now = pktNow(), today = now.toISOString().slice(0, 10);
  const dow = (now.getUTCDay() + 6) % 7;
  const mon = new Date(now); mon.setUTCDate(now.getUTCDate() - dow);
  const ago = (n) => {
    const d = new Date(now); d.setUTCMonth(d.getUTCMonth() - n); d.setUTCDate(d.getUTCDate() + 1);
    return d.toISOString().slice(0, 10);
  };
  return {
    today,
    list: [
      { id: 'week', label: 'Weekly', from: mon.toISOString().slice(0, 10) },
      { id: 'month', label: 'Monthly', from: today.slice(0, 7) + '-01' },
      { id: 'm3', label: '3 Months', from: ago(3) },
      { id: 'm6', label: '6 Months', from: ago(6) },
      { id: 'y1', label: '1 Year', from: ago(12) },
    ],
  };
}

// Discipline: har entry ko ek jaisi shakal me lao (purani site wala logic).
export function discNormalize(strat, e) {
  if (strat.crt) {
    return {
      date: e.date || '', result: e.result || '', notes: e.notes || '',
      items: [
        { label: 'Key level tha', ok: !!e.keyLevelTha },
        { label: 'Candle strong thi', ok: !!e.strong },
        { label: 'TBS hua', ok: !!e.tbs },
        { label: 'Model #1 bana', ok: !!e.model1 },
      ],
      entry: !!e.entryTaken || (e.result && e.result !== 'No Trade'),
    };
  }
  const labels = strat.checklist || [];
  const checks = Array.isArray(e.checks) ? e.checks : [];
  return {
    date: e.date || '', result: e.result || '', notes: e.notes || '',
    items: labels.slice(0, -1).map((l, i) => ({ label: l, ok: !!checks[i] })),
    entry: (labels.length ? !!checks[labels.length - 1] : false) || (e.result && e.result !== 'No Trade'),
  };
}
