"use client";
import React, { useState } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ReferenceLine, ResponsiveContainer,
} from 'recharts';
import { useRouter } from 'next/navigation';

interface AIAnalysisResult {
  score: number;
  volatility_edge: number;
  explanation: string;
  probability_of_profit?: number;
}

export default function StraddleDashboard() {
  // ── Input state ─────────────────────────────────────────────────────────────
  const [ticker,            setTicker]            = useState('AAPL');
  const [strike,            setStrike]            = useState(150);
  const [isFetchingPrice,   setIsFetchingPrice]   = useState(false);
  const [priceError,        setPriceError]        = useState<string | null>(null);
  const [currentStockPrice, setCurrentStockPrice] = useState<string>('0');

  // String-based decimal states to fix controlled input typing
  const [callPremium,   setCallPremium]   = useState('3.50');
  const [putPremium,    setPutPremium]    = useState('3.20');
  const [currentIV,     setCurrentIV]     = useState('0.24');
  const [historicalVol, setHistoricalVol] = useState('0.28');

  const [daysToExpiry,     setDaysToExpiry]     = useState(30);
  const [upcomingEarnings, setUpcomingEarnings] = useState(false);

  // ── AI result state ─────────────────────────────────────────────────────────
  const [data,    setData]    = useState<AIAnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);

  const router = useRouter();

  // Parse string fields to numbers for calculations
  const callPremiumNum   = parseFloat(callPremium   || '0');
  const putPremiumNum    = parseFloat(putPremium    || '0');
  const currentIVNum     = parseFloat(currentIV     || '0');
  const historicalVolNum = parseFloat(historicalVol || '0');
  const totalCost        = callPremiumNum + putPremiumNum;

  // ── Decimal input helpers ───────────────────────────────────────────────────
  // Only allows digits and a single decimal point while typing
  const decimalOnChange = (setter: (v: string) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (/^\d*\.?\d*$/.test(val)) setter(val);
  };

  // On blur: clamp to >= 0 and format to 2 decimal places
  const decimalOnBlur = (value: string, setter: (v: string) => void) => () => {
    const n = parseFloat(value);
    setter(isNaN(n) || n < 0 ? '0.00' : n.toFixed(2));
  };

  // ── Actions ─────────────────────────────────────────────────────────────────
  const analyzeStraddle = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ticker,
          currentIV:            currentIVNum,
          historicalVolatility: historicalVolNum,
          daysToExpiry,
          upcomingEarnings,
          currentStockPrice,
        }),
      });
      setData(await res.json());
    } catch (err) {
      console.error('Analysis failed', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchLiveStockPrice = async () => {
    if (!ticker) { setPriceError('Please enter a ticker first.'); return; }
    setIsFetchingPrice(true);
    setPriceError(null);
    try {
      const res  = await fetch(`/api/quote?ticker=${ticker}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to fetch price');
      setStrike(Math.round(data.currentPrice));
      setCurrentStockPrice(data.currentPrice.toString());
    } catch (err: any) {
      setPriceError(err.message);
    } finally {
      setIsFetchingPrice(false);
    }
  };

  const goToImprovementPage = () => {
    const q = new URLSearchParams({
      ticker,
      strike:      strike.toString(),
      callPremium: callPremium,
      putPremium:  putPremium,
      currentIV:   currentIV,
    }).toString();
    router.push(`/improve?${q}`);
  };

  // ── Chart data ──────────────────────────────────────────────────────────────
  const chartData  = [];
  const rangeLower = Math.round(strike - totalCost * 2.5);
  const rangeUpper = Math.round(strike + totalCost * 2.5);
  for (let price = rangeLower; price <= rangeUpper; price += 1) {
    const callProfit = Math.max(0, price - strike) - callPremiumNum;
    const putProfit  = Math.max(0, strike - price) - putPremiumNum;
    chartData.push({ price, profit: parseFloat((callProfit + putProfit).toFixed(2)) });
  }

  // ── Shared style props ──────────────────────────────────────────────────────
  const axisStyle = {
    stroke: '#475569', fontSize: 11, fontFamily: 'DM Mono, monospace',
  } as const;
  const tooltipStyle = {
    contentStyle: {
      background: '#0f172a', border: '0.5px solid #1e293b',
      borderRadius: '8px', fontSize: '12px', fontFamily: 'DM Mono, monospace',
    },
    labelStyle: { color: '#94a3b8' },
    itemStyle:  { color: '#e2e8f0' },
  };

  // ── Shared input classes ────────────────────────────────────────────────────
  const inputCls =
    'w-full bg-navy-950 border border-navy-600 rounded-lg px-3 py-2 font-data text-sm text-slate-200 outline-none focus:border-cyan-400 transition-colors';
  const labelCls =
    'block font-data text-[10px] uppercase tracking-widest text-slate-500 mb-1.5';

  return (
    <div className="max-w-5xl mx-auto px-6 space-y-4">

      {/* ── Educational Banner ──────────────────────────────────────────────── */}
      <div className="bg-navy-800 border-l-[3px] border-cyan-300 rounded-r-xl p-4">
        <h3 className="font-semibold text-sm text-cyan-100 mb-1.5">What is a Long Straddle?</h3>
        <p className="font-data text-xs text-slate-400 leading-relaxed">
          A strategy where you buy a Call and a Put at the exact same strike price. You are betting that
          the stock will make a <strong className="text-slate-200">massive move</strong> in either direction — up or down,
          as long as it clears both breakeven points.
        </p>
      </div>

      {/* ── Input Panel ─────────────────────────────────────────────────────── */}
      <div className="bg-navy-900 border border-navy-600 rounded-2xl p-5 space-y-4">

        {/* Row 1: Ticker + Strike */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Ticker Symbol</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={ticker}
                onChange={(e) => setTicker(e.target.value.toUpperCase())}
                placeholder="e.g. AAPL"
                className={inputCls + ' uppercase'}
              />
              <button
                onClick={fetchLiveStockPrice}
                disabled={isFetchingPrice}
                className="bg-navy-500 hover:bg-navy-400 disabled:opacity-40 disabled:cursor-not-allowed text-cyan-100 font-data text-xs px-4 py-2 rounded-lg border border-navy-500 transition-colors whitespace-nowrap"
              >
                {isFetchingPrice ? 'Fetching...' : 'Live ATM'}
              </button>
            </div>
            {priceError && (
              <p className="font-data text-[10px] text-rose-400 mt-1.5">{priceError}</p>
            )}
          </div>

          <div>
            <label className={labelCls}>Strike Price ($)</label>
            <input
              type="number"
              min="0"
              value={strike || ''}
              onChange={(e) => setStrike(Math.max(0, Number(e.target.value)))}
              placeholder="e.g. 150"
              className={inputCls}
            />
          </div>
        </div>

        {/* Row 2: Remaining fields */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">

          <div>
            <label className={labelCls}>Call Premium ($)</label>
            <input
              type="text"
              inputMode="decimal"
              value={callPremium}
              onChange={decimalOnChange(setCallPremium)}
              onBlur={decimalOnBlur(callPremium, setCallPremium)}
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>Put Premium ($)</label>
            <input
              type="text"
              inputMode="decimal"
              value={putPremium}
              onChange={decimalOnChange(setPutPremium)}
              onBlur={decimalOnBlur(putPremium, setPutPremium)}
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>Implied Vol (IV)</label>
            <input
              type="text"
              inputMode="decimal"
              value={currentIV}
              onChange={decimalOnChange(setCurrentIV)}
              onBlur={decimalOnBlur(currentIV, setCurrentIV)}
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>Historical Vol (HV)</label>
            <input
              type="text"
              inputMode="decimal"
              value={historicalVol}
              onChange={decimalOnChange(setHistoricalVol)}
              onBlur={decimalOnBlur(historicalVol, setHistoricalVol)}
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>Days to Expiry</label>
            <input
              type="number"
              min="0"
              value={daysToExpiry}
              onChange={(e) => setDaysToExpiry(Math.max(0, Number(e.target.value)))}
              className={inputCls}
            />
          </div>

          <div className="flex items-center gap-2.5 pt-5">
            <input
              type="checkbox"
              id="earnings"
              checked={upcomingEarnings}
              onChange={(e) => setUpcomingEarnings(e.target.checked)}
              className="w-3.5 h-3.5 accent-cyan-400 cursor-pointer"
            />
            <label htmlFor="earnings" className="font-data text-xs text-slate-400 cursor-pointer">
              Upcoming Earnings?
            </label>
          </div>

        </div>
      </div>

      {/* ── CTA Button ──────────────────────────────────────────────────────── */}
      <button
        onClick={analyzeStraddle}
        disabled={loading}
        className="w-full bg-navy-500 hover:bg-navy-400 disabled:bg-navy-600 disabled:text-slate-500 text-cyan-100 font-semibold py-3 rounded-xl transition-colors font-data text-sm tracking-wide"
      >
        {loading ? 'Consulting Quant AI Agent...' : 'Analyze Straddle Strategy'}
      </button>

      {/* ── AI Metrics ──────────────────────────────────────────────────────── */}
      {data && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 animate-fade-in">
          <div className="bg-navy-900 border border-navy-600 rounded-xl p-4">
            <p className="font-data text-[10px] uppercase tracking-widest text-slate-500 mb-2">AI Strategy Score</p>
            <p className={`text-3xl font-bold tracking-tight ${data.score >= 70 ? 'text-cyan-400' : 'text-amber-400'}`}>
              {data.score}
              <span className="text-base font-normal text-slate-600 ml-1">/ 100</span>
            </p>
            <p className="font-data text-[10px] text-slate-600 mt-1.5">
              {data.score >= 70 ? 'Strong setup' : 'Moderate setup'}
            </p>
          </div>

          <div className="bg-navy-900 border border-navy-600 rounded-xl p-4">
            <p className="font-data text-[10px] uppercase tracking-widest text-slate-500 mb-2">Calculated Vol Edge</p>
            <p className="text-3xl font-bold tracking-tight text-amber-400">
              {(data.volatility_edge * 100).toFixed(1)}%
            </p>
            <p className="font-data text-[10px] text-slate-600 mt-1.5">HV − IV spread</p>
          </div>

          <div className="bg-navy-900 border border-navy-600 rounded-xl p-4">
            <p className="font-data text-[10px] uppercase tracking-widest text-slate-500 mb-2">AI Synthesis</p>
            <p className="font-data text-[11px] text-slate-400 leading-relaxed">{data.explanation}</p>
          </div>
        </div>
      )}

      {/* ── Payoff Chart ────────────────────────────────────────────────────── */}
      <div className="bg-navy-900 border border-navy-600 rounded-2xl p-5">
      <h3 className="font-semibold text-sm text-slate-100 mb-0.5">Visual Risk Profile / Payoff Diagram</h3>
      <p className="font-data text-[10px] text-slate-400 mb-5">
        Interactive P/L modeling at expiration · Strike ${strike} · Total Cost ${totalCost.toFixed(2)}
      </p>

      <div style={{ width: '100%', height: '320px', minHeight: '320px' }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.04)" />
            <XAxis dataKey="price" {...axisStyle} tickFormatter={(v) => `$${v}`} />
            
            {/* UPDATED Y-AXIS: Forced domain boundaries prevent 0 baseline clipping */}
            <YAxis 
              {...axisStyle} 
              tickFormatter={(v) => `$${v}`} 
              domain={[dataMin => Math.min(dataMin, 0), dataMax => Math.max(dataMax, 0)]}
            />
            
            <Tooltip {...tooltipStyle} formatter={(v) => [`$${v}`, 'Profit / Loss']} />
            <ReferenceLine y={0} stroke="#f43f5e" strokeWidth={1.5} />
            
            <ReferenceLine
              x={strike - totalCost}
              stroke="#22c55e"
              strokeDasharray="4 4"
              strokeWidth={1.5}
              label={{ value: 'Lower BE', fill: '#22c55e', fontSize: 10, fontFamily: 'DM Mono, monospace', position: 'top' }}
            />
            <ReferenceLine
              x={strike + totalCost}
              stroke="#22c55e"
              strokeDasharray="4 4"
              strokeWidth={1.5}
              label={{ value: 'Upper BE', fill: '#22c55e', fontSize: 10, fontFamily: 'DM Mono, monospace', position: 'top' }}
            />
            <Line
              type="monotone"
              dataKey="profit"
              stroke="#38bdf8"
              strokeWidth={2.5}
              dot={false}
              activeDot={{ r: 5, fill: '#38bdf8' }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="flex gap-6 mt-3">
        <span className="font-data text-[10px] text-green-400">↙ Lower BE: ${(strike - totalCost).toFixed(2)}</span>
        <span className="font-data text-[10px] text-green-400">↘ Upper BE: ${(strike + totalCost).toFixed(2)}</span>
      </div>
    </div>

          {/* ── Improve CTA ─────────────────────────────────────────────────────── */}
          <button
            onClick={goToImprovementPage}
            className="w-full bg-navy-700 hover:bg-navy-500 border border-navy-500 text-cyan-100 font-semibold py-3.5 rounded-xl transition-all font-data text-sm tracking-wide flex items-center justify-center gap-2"
          >
            ✦ How can I improve this strategy?
          </button>

          {/* ── Risk Disclosure ─────────────────────────────────────────────────── */}
          <div className="bg-[#1a0a0f] border border-[#3b1120] rounded-xl p-4 font-data text-[11px] text-rose-300 leading-relaxed">
            <strong className="text-rose-400">Risk Disclosure: </strong>
            Options trading entails significant capital risk and is not appropriate for all investors.
            Maximum loss on a long straddle equals 100% of premium paid (
            <strong className="text-rose-400">${(totalCost * 100).toFixed(2)} per standard contract</strong>
            ). Model predictions derived via analytical heuristic matrices do not establish concrete performance guarantees.
          </div>

    </div>
  );
}