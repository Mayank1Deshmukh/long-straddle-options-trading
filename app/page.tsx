import StraddleDashboard from './components/StraddleDashboard';

export default function Home() {
  return (
    <main className="min-h-screen bg-navy-950">

      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <header className="bg-navy-950 border-b border-navy-600 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-2 h-2 rounded-full bg-cyan-400 block" />
            <span className="text-lg font-bold tracking-tight text-slate-100">
              Quant<span className="text-cyan-400">AI</span>
            </span>
          </div>
          <nav className="flex gap-5">
            <a href="#" className="font-data text-xs text-cyan-300 hover:text-white transition-colors">Dashboard</a>
            <a href="#" className="font-data text-xs text-slate-500 hover:text-white transition-colors">Methodology</a>
          </nav>
        </div>
      </header>

      {/* ── Page Heading ────────────────────────────────────────────────────── */}
      <div className="max-w-5xl mx-auto px-6 pt-8 pb-2">
        <h1 className="text-2xl font-bold text-slate-100 tracking-tight">Options Strategy Analyzer</h1>
        <p className="font-data text-xs text-slate-500 mt-1.5 leading-relaxed">
          Evaluate volatility edge & probability of profit for long straddles using LLM-powered quantitative heuristics.
        </p>
      </div>

      {/* ── Main Content ────────────────────────────────────────────────────── */}
      <div className="py-6">
        <StraddleDashboard />
      </div>
    </main>
  );
}