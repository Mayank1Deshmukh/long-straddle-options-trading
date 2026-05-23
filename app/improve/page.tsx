"use client";
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ReferenceLine, ResponsiveContainer
} from 'recharts';

interface OptimizedData {
  recommended_strategy: string;
  suggested_strikes: string;
  cost_profile: string;
  why_it_increases_pop: string;
}

function ImproveDashboard() {
  const searchParams = useSearchParams();

  const ticker      = searchParams.get('ticker')      || 'Unknown';
  const originalStrike = searchParams.get('strike')   || '0';
  const callPremium = searchParams.get('callPremium') || '0';
  const putPremium  = searchParams.get('putPremium')  || '0';
  const currentIV   = searchParams.get('currentIV')   || '0';

  const numStrike       = parseFloat(originalStrike);
  const totalCost       = parseFloat(callPremium) + parseFloat(putPremium);
  const totalOriginalCost = totalCost.toFixed(2);

  const [optimizedData, setOptimizedData] = useState<OptimizedData | null>(null);
  const [loading, setLoading]             = useState(true);
  const [error, setError]                 = useState<string | null>(null);

  useEffect(() => {
    const fetchOptimization = async () => {
      try {
        const res = await fetch('/api/optimize', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ticker, strike: originalStrike, callPremium, putPremium, currentIV }),
        });
        if (!res.ok) throw new Error('Failed to fetch AI optimization');
        setOptimizedData(await res.json());
      } catch (err) {
        console.error(err);
        setError('The AI agent encountered an error. Please try again.');
      } finally {
        setLoading(false);
      }
    };
    fetchOptimization();
  }, [ticker, originalStrike, callPremium, putPremium, currentIV]);

  // ── Chart 1: Original Straddle ──────────────────────────────────────────────
  const chartDataOriginal = [];
  const rangeLower = Math.round(numStrike - totalCost * 2.5);
  const rangeUpper = Math.round(numStrike + totalCost * 2.5);
  for (let price = rangeLower; price <= rangeUpper; price += 1) {
    const callProfit = Math.max(0, price - numStrike) - parseFloat(callPremium);
    const putProfit  = Math.max(0, numStrike - price) - parseFloat(putPremium);
    chartDataOriginal.push({ price, profit: parseFloat((callProfit + putProfit).toFixed(2)) });
  }

  // ── Chart 2: AI Representative Shape ───────────────────────────────────────
  let chartDataOptimized: { price: number; profit: number }[] = [];
  if (optimizedData) {
    const sName = optimizedData.recommended_strategy.toLowerCase();
    if (sName.includes('condor') || sName.includes('butterfly')) {
      chartDataOptimized = [
        { price: numStrike - totalCost * 1.5, profit: -totalCost * 0.4 },
        { price: numStrike - totalCost * 0.8, profit: -totalCost * 0.4 },
        { price: numStrike - totalCost * 0.4, profit:  totalCost * 0.6 },
        { price: numStrike + totalCost * 0.4, profit:  totalCost * 0.6 },
        { price: numStrike + totalCost * 0.8, profit: -totalCost * 0.4 },
        { price: numStrike + totalCost * 1.5, profit: -totalCost * 0.4 },
      ];
    } else if (sName.includes('strangle')) {
      chartDataOptimized = [
        { price: numStrike - totalCost * 2.5, profit:  totalCost * 1.5 },
        { price: numStrike - totalCost * 0.9, profit: -totalCost * 0.5 },
        { price: numStrike + totalCost * 0.9, profit: -totalCost * 0.5 },
        { price: numStrike + totalCost * 2.5, profit:  totalCost * 1.5 },
      ];
    } else {
      chartDataOptimized = [
        { price: numStrike - totalCost * 1.5, profit: -totalCost * 0.6 },
        { price: numStrike - totalCost * 0.5, profit: -totalCost * 0.6 },
        { price: numStrike + totalCost * 0.5, profit:  totalCost * 0.4 },
        { price: numStrike + totalCost * 1.5, profit:  totalCost * 0.4 },
      ];
    }
  }

  // ── Shared chart style props ────────────────────────────────────────────────
  const axisStyle  = { stroke: '#475569', fontSize: 10, fontFamily: 'DM Mono, monospace' };
  const gridStyle  = { strokeDasharray: '3 3', vertical: false, stroke: 'rgba(255,255,255,0.04)' };
  const tooltipStyle = {
    contentStyle: {
      background: '#0f172a', border: '0.5px solid #1e293b',
      borderRadius: '8px', fontSize: '12px', fontFamily: 'DM Mono, monospace',
    },
    labelStyle: { color: '#94a3b8' },
    itemStyle:  { color: '#e2e8f0' },
  };

  return (
    <div className="min-h-screen bg-navy-950 font-sans">

      {/* ── Top Bar ─────────────────────────────────────────────────────────── */}
      <div className="border-b border-navy-600 bg-navy-950 sticky top-0 z-10 px-7 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="w-2 h-2 rounded-full bg-cyan-400 block" />
          <span className="font-data text-xs uppercase tracking-widest text-slate-500">Straddle Analyzer</span>
        </div>
        <Link
          href="/"
          className="flex items-center gap-1.5 font-data text-xs text-slate-500 border border-navy-600 rounded-lg px-3.5 py-1.5 hover:text-slate-200 hover:border-slate-600 transition-all"
        >
          ← Back to Dashboard
        </Link>
      </div>

      <div className="max-w-6xl mx-auto px-7 py-8">

        {/* ── Page Heading ──────────────────────────────────────────────────── */}
        <div className="mb-6">
          <div className="inline-flex items-center gap-2 bg-navy-900 border border-navy-600 rounded-full px-3 py-1 font-data text-xs text-cyan-300 mb-3">
            {ticker} · Long Straddle Analysis
          </div>
          <h1 className="text-2xl font-bold text-slate-100 tracking-tight">AI Strategy Optimization</h1>
          <p className="font-data text-xs text-slate-500 mt-1">
            Quantitative comparison · Strike ${originalStrike} · IV {(parseFloat(currentIV) * 100).toFixed(1)}%
          </p>
        </div>

        {/* ── Two-column grid ───────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 gap-4">

          {/* LEFT: Original */}
          <div className="bg-navy-900 border border-navy-600 rounded-2xl p-6 flex flex-col gap-5">
            <div>
              <span className="inline-flex items-center gap-1.5 bg-navy-600 text-slate-400 font-data text-[10px] uppercase tracking-widest px-3 py-1 rounded-full mb-4">
                Original Setup
              </span>
              <h2 className="text-lg font-bold text-slate-100">{ticker} Long Straddle</h2>
            </div>

            {/* Stats */}
            <ul className="space-y-0">
              {[
                { label: 'Strike Price',       value: `$${originalStrike}`,      color: 'text-slate-100' },
                { label: 'Call Premium',        value: `$${callPremium}`,         color: 'text-slate-100' },
                { label: 'Put Premium',         value: `$${putPremium}`,          color: 'text-slate-100' },
                { label: 'Total Cost (Max Risk)', value: `$${totalOriginalCost}`, color: 'text-rose-400' },
              ].map(({ label, value, color }) => (
                <li key={label} className="flex justify-between items-center py-3 border-b border-navy-600 last:border-0">
                  <span className="font-data text-xs text-slate-500">{label}</span>
                  <span className={`font-data text-sm font-medium ${color}`}>{value}</span>
                </li>
              ))}
            </ul>

            {/* Payoff chart */}
            <div>
              <p className="font-data text-[10px] uppercase tracking-widest text-slate-600 mb-3">Payoff Profile</p>
              <div style={{ width: '100%', height: '170px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartDataOriginal}>
                    <CartesianGrid {...gridStyle} />
                    <XAxis dataKey="price" {...axisStyle} tickFormatter={(v) => `$${v}`} />
                    <YAxis {...axisStyle} tickFormatter={(v) => `$${v}`} />
                    <Tooltip {...tooltipStyle} formatter={(v) => [`$${v}`, 'P/L']} />
                    <ReferenceLine y={0} stroke="#f43f5e" strokeWidth={1.5} />
                    <Line type="monotone" dataKey="profit" stroke="#3b82f6" strokeWidth={2.5} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Warning */}
            <div className="bg-[#1a0a0f] border border-[#3b1120] rounded-xl p-3.5 font-data text-[11px] text-rose-300 leading-relaxed mt-auto">
              <span className="text-rose-400 font-medium">Warning: </span>
              Long straddles suffer from severe IV crush and time decay (Theta). They require massive directional movement to achieve profitability.
            </div>
          </div>

          {/* RIGHT: AI */}
          <div className="bg-[#060f1e] border border-navy-500 rounded-2xl p-6 flex flex-col gap-5 relative overflow-hidden">
            {/* Subtle glow */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-[radial-gradient(circle_at_100%_0%,rgba(14,100,200,0.10)_0%,transparent_70%)] pointer-events-none" />

            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 bg-navy-700 text-cyan-300 font-data text-[10px] uppercase tracking-widest px-3 py-1 rounded-full">
                AI Recommendation
              </span>
              <span className="inline-flex items-center gap-1.5 bg-[#052e16] text-green-400 font-data text-[10px] uppercase tracking-widest px-3 py-1 rounded-full">
                POP Optimized
              </span>
            </div>

            {loading ? (
              <div className="flex flex-col items-center justify-center flex-1 py-16 gap-4">
                <div className="w-8 h-8 border-2 border-navy-500 border-t-cyan-300 rounded-full animate-spin-fast" />
                <p className="font-data text-xs text-cyan-300 animate-pulse-slow">Running quantitative analysis...</p>
              </div>
            ) : error ? (
              <div className="text-rose-400 font-data text-sm py-6">{error}</div>
            ) : optimizedData ? (
              <div className="animate-fade-in flex flex-col gap-5">
                <h2 className="text-lg font-bold text-cyan-100">
                  {ticker} {optimizedData.recommended_strategy}
                </h2>

                <ul className="space-y-0">
                  {[
                    { label: 'Suggested Setup',  value: optimizedData.suggested_strikes, color: 'text-cyan-100' },
                    { label: 'New Cost Profile',  value: optimizedData.cost_profile,      color: 'text-emerald-400' },
                  ].map(({ label, value, color }) => (
                    <li key={label} className="flex justify-between items-start py-3 border-b border-navy-500 last:border-0 gap-4">
                      <span className="font-data text-xs text-slate-500 shrink-0">{label}</span>
                      <span className={`font-data text-sm font-medium text-right ${color}`}>{value}</span>
                    </li>
                  ))}
                </ul>

                {/* AI chart */}
                <div>
                  <p className="font-data text-[10px] uppercase tracking-widest text-slate-600 mb-3">Representative Payoff Shape</p>
                  <div style={{ width: '100%', height: '170px' }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={chartDataOptimized}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.04)" />
                        <XAxis dataKey="price" stroke="#475569" fontSize={10} fontFamily="DM Mono, monospace" tickFormatter={(v) => `$${v}`} />
                        <YAxis stroke="#475569" fontSize={10} fontFamily="DM Mono, monospace" tickFormatter={(v) => `$${v}`} />
                        <Tooltip {...tooltipStyle} formatter={(v) => [`$${v}`, 'P/L']} />
                        <ReferenceLine y={0} stroke="#f43f5e" strokeWidth={1.5} />
                        <Line type="linear" dataKey="profit" stroke="#22d3ee" strokeWidth={2.5} dot={{ r: 3, fill: '#22d3ee' }} activeDot={{ r: 5 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Why POP */}
                <div className="bg-navy-800 border border-navy-500 rounded-xl p-4 mt-auto">
                  <p className="font-data text-[10px] uppercase tracking-widest text-cyan-400 mb-2">Why this increases POP</p>
                  <p className="font-data text-xs text-slate-400 leading-relaxed">{optimizedData.why_it_increases_pop}</p>
                </div>
              </div>
            ) : null}
          </div>

        </div>
      </div>
    </div>
  );
}

export default function ImprovePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-navy-950 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-2 border-navy-500 border-t-cyan-300 rounded-full animate-spin-fast" />
          <p className="font-data text-xs text-slate-500">Loading AI Engine...</p>
        </div>
      </div>
    }>
      <ImproveDashboard />
    </Suspense>
  );
}