import { useMemo, useState } from 'react';
import { ArrowLeftRight, CloudDownload } from 'lucide-react';
import { CopyButton } from '../CopyButton';

/** Rates from the European Central Bank via frankfurter.dev (free, no key). Fetched only when asked. */
const RATES_URL = 'https://api.frankfurter.dev/v1/latest';
const CACHE = 'dev-toolbench:fx-rates';

const COMMON = ['USD', 'EUR', 'GBP', 'INR', 'JPY', 'CNY', 'AUD', 'CAD', 'CHF', 'SGD', 'AED', 'HKD', 'SEK', 'NZD', 'ZAR', 'BRL', 'MXN', 'KRW'];
const NAMES = new Intl.DisplayNames(undefined, { type: 'currency' });

interface Rates {
  base: string;
  date: string;
  rates: Record<string, number>;
  fetchedAt: string;
}

const loadCache = (): Rates | null => {
  try {
    return JSON.parse(localStorage.getItem(CACHE) ?? 'null');
  } catch {
    return null;
  }
};

export default function ExchangeRateView() {
  const [rates, setRates] = useState<Rates | null>(loadCache);
  const [amount, setAmount] = useState('100');
  const [from, setFrom] = useState('USD');
  const [to, setTo] = useState('INR');
  const [manual, setManual] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  const fetchRates = async () => {
    setBusy(true);
    setStatus('');
    try {
      const res = await fetch(`${RATES_URL}?base=EUR`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const r: Rates = { base: 'EUR', date: data.date, rates: { EUR: 1, ...data.rates }, fetchedAt: new Date().toISOString() };
      setRates(r);
      localStorage.setItem(CACHE, JSON.stringify(r));
    } catch (e) {
      setStatus(`Could not get rates (${e instanceof Error ? e.message : 'offline?'}). Type a rate by hand below.`);
    } finally {
      setBusy(false);
    }
  };

  const codes = useMemo(() => {
    const all = new Set([...COMMON, ...Object.keys(rates?.rates ?? {})]);
    return [...all].sort((a, b) => (COMMON.indexOf(a) + 1 || 99) - (COMMON.indexOf(b) + 1 || 99) || a.localeCompare(b));
  }, [rates]);

  const auto = rates && rates.rates[from] && rates.rates[to] ? rates.rates[to] / rates.rates[from] : null;
  const rate = manual.trim() ? Number(manual) : auto;
  const amt = Number(amount.replace(/,/g, ''));
  const result = rate != null && Number.isFinite(rate) && Number.isFinite(amt) ? amt * rate : null;
  const money = (v: number, cur: string) => {
    try {
      return new Intl.NumberFormat(undefined, { style: 'currency', currency: cur, maximumFractionDigits: 4 }).format(v);
    } catch {
      return `${v.toFixed(4)} ${cur}`;
    }
  };
  const name = (c: string) => {
    try {
      return NAMES.of(c) ?? c;
    } catch {
      return c;
    }
  };

  return (
    <div className="tool-view">
      <section className="options-panel zpl-settings">
        <div className="zpl-toolbar">
          <button type="button" className="btn btn-primary btn-sm" onClick={fetchRates} disabled={busy}>
            <CloudDownload size={14} /> {rates ? 'Refresh rates' : 'Get today’s rates'}
          </button>
          <span className="muted" style={{ fontSize: 12 }}>
            {rates ? `ECB reference rates for ${rates.date} (fetched ${new Date(rates.fetchedAt).toLocaleString()}).` : 'Needs the internet: downloads European Central Bank reference rates from frankfurter.dev. Nothing else is sent.'}
          </span>
        </div>
        {status && <div className="inline-error">{status}</div>}
        <div className="fx-row">
          <input className="option-input fx-amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} aria-label="Amount" />
          <select className="option-input" value={from} onChange={(e) => { setFrom(e.target.value); setManual(''); }} aria-label="From currency">
            {codes.map((c) => <option key={c} value={c}>{c} · {name(c)}</option>)}
          </select>
          <button type="button" className="btn btn-ghost btn-sm btn-icon" aria-label="Swap currencies" onClick={() => { setFrom(to); setTo(from); setManual(''); }}>
            <ArrowLeftRight size={14} />
          </button>
          <select className="option-input" value={to} onChange={(e) => { setTo(e.target.value); setManual(''); }} aria-label="To currency">
            {codes.map((c) => <option key={c} value={c}>{c} · {name(c)}</option>)}
          </select>
        </div>
        <div className="zpl-setting-row">
          <span className="option-label">Rate (1 {from} = ? {to})</span>
          <div className="zpl-size">
            <input className="option-input" style={{ maxWidth: 180 }} inputMode="decimal" aria-label="Exchange rate" placeholder={auto ? auto.toPrecision(6) : 'type a rate'} value={manual} onChange={(e) => setManual(e.target.value)} />
            <span className="muted">{manual.trim() ? 'your own rate' : auto ? 'from ECB rates; type to override' : 'no rate yet: fetch rates or type one'}</span>
          </div>
        </div>
      </section>
      {result != null && (
        <section className="size-table-card fx-result">
          <div className="fx-big">{money(result, to)}</div>
          <div className="muted">
            {money(amt, from)} at 1 {from} = {rate!.toPrecision(6)} {to} · 1 {to} = {(1 / rate!).toPrecision(6)} {from}
          </div>
          <CopyButton text={result.toFixed(2)} label="Copy amount" />
          <p className="muted" style={{ fontSize: 12, marginBottom: 0 }}>Reference rates are mid-market values published once each working day; banks and card providers add their own margin.</p>
        </section>
      )}
    </div>
  );
}
