const { useState, useMemo } = React;

function NumberInput({ label, value, onChange, min, max, step = 0.01 }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-sm text-slate-600">{label}</label>
      <input
        type="number"
        className="px-3 py-2 border rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
    </div>
  );
}

function SelectInput({ label, value, onChange, options }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-sm text-slate-600">{label}</label>
      <select
        className="px-3 py-2 border rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
        value={value}
        onChange={(e) => onChange(parseInt(e.target.value))}
      >
        {options.map((opt) => (
          <option key={opt} value={opt}>{opt}</option>
        ))}
      </select>
    </div>
  );
}

function StrategyGrid({ strategy, maxTries, simulator, bestC, baseCost, scrollCost }) {
  if (!strategy) return null;
  const headerCols = maxTries + 2;
  const dataCols = maxTries + 2;

  const hasSim = !!simulator;

  return (
    <div className="space-y-2">
      <div
        className="grid gap-1 items-center"
        style={{ gridTemplateColumns: `repeat(${headerCols}, minmax(0, 1fr))` }}
      >
        <div className="text-xs text-slate-500 text-center">成功\失敗</div>
        {Array.from({ length: maxTries + 1 }, (_, n) => (
          <div key={n} className="text-xs text-slate-500 text-center">{n}</div>
        ))}
      </div>
      {Array.from({ length: maxTries + 1 }, (_, m) => (
        <div
          key={m}
          className="grid gap-1 items-center"
          style={{ gridTemplateColumns: `repeat(${dataCols}, minmax(0, 1fr))` }}
        >
          <div className="text-xs text-slate-500 text-center">{m}</div>
          {Array.from({ length: maxTries + 1 }, (_, n) => {
            if (m + n > maxTries) {
              return <div key={`${m}-${n}`} />;
            }
            const go = strategy[m][n] === 1;
            const pReach = hasSim ? simulator.prob[m][n] : 0;
            const pTerm = hasSim ? simulator.terminal[m][n] : 0;
            const title = `S=${m}, F=${n}\n到達機率=${hasSim ? pReach.toFixed(6) : '-'}\n終點機率=${hasSim ? pTerm.toFixed(6) : '-'}`;
            const cellClass = go
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-slate-50 text-slate-500 border-slate-200';

            const isCut = bestC && n === bestC[m];
            const cutClass = isCut ? ' border-l-4 border-l-rose-400' : '';
          
            const terminalClass = hasSim && pTerm > 0 ? ' bg-amber-100' : '';

            return (
              <div
                key={`${m}-${n}`}
                className={`h-8 px-2 flex items-center justify-center text-xs border rounded-sm ${cellClass}${cutClass}${terminalClass} relative group cursor-pointer`}
                title={title}
              >
                {go ? '繼續' : '停手'}
                <div className="absolute hidden group-hover:block z-10 bottom-full left-1/2 transform -translate-x-1/2 mb-1 p-2 bg-white border border-gray-300 rounded shadow-lg text-xs text-gray-800 whitespace-pre-line w-48">
                  {title}
                </div>
              </div>
            );
          })}
        </div>
      ))}
      <div className="flex flex-wrap gap-3 text-xs text-slate-600 mt-2">
        <div className="flex items-center gap-2"><span className="inline-block w-3 h-3 bg-emerald-200 border border-emerald-300" />繼續</div>
        <div className="flex items-center gap-2"><span className="inline-block w-3 h-3 bg-slate-200 border border-slate-300" />停手</div>
        <div className="flex items-center gap-2"><span className="inline-block w-3 h-3 bg-amber-100 border border-amber-200" />終點</div>
        <div className="flex items-center gap-2"><span className="inline-block w-3 h-3 bg-rose-200 border-l-rose-400 border-l-4" />c[i] 截斷邊界</div>
      </div>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="p-3 rounded-lg bg-white border">
      <div className="text-xs text-slate-500">{label}</div>
      <div className="text-xl font-semibold text-slate-800">{value}</div>
    </div>
  );
}

function App() {
  const [oneSuccessProb, setOneSuccessProb] = useState(0.6);
  const [maxTries, setMaxTries] = useState(10);
  const [target, setTarget] = useState(7);
  const [baseCost, setBaseCost] = useState(0.2);
  const [scrollCost, setScrollCost] = useState(1.0);

  const targetOptions = useMemo(() => Array.from({ length: maxTries }, (_, i) => i + 1), [maxTries]);
  const maxTriesOptions = useMemo(() => Array.from({ length: 10 }, (_, i) => i + 1), []);

  const result = useMemo(() => {
    return window.optimizeStrategy({ oneSuccessProb, maxTries, target, baseCost, scrollCost });
  }, [oneSuccessProb, maxTries, target, baseCost, scrollCost]);

  const sim = result.simulator;

  return (
    <div className="min-h-screen">
      <header className="bg-white border-b">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold">卷軸強化策略優化器</h1>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-1 space-y-4">
          <div className="p-4 rounded-lg bg-white border space-y-3">
            <h2 className="font-semibold">參數設置</h2>
            <p className="text-xs text-slate-500">在下列參數中調整成功機率、最大次數、目標次數與成本，系統會搜索滿足剪枝策略的最優停手策略，使首次成功的期望成本最小。</p>
            <NumberInput label="單次成功機率 (0~1)" value={oneSuccessProb} onChange={(v) => setOneSuccessProb(Math.max(0, Math.min(1, v)))} min={0} max={1} step={0.01} />
            <SelectInput label="最大次數 MAX_TRIES" value={maxTries} onChange={setMaxTries} options={maxTriesOptions} />
            <SelectInput label="目標成功次數 TARGET" value={target} onChange={setTarget} options={targetOptions} />
            <NumberInput label="基礎成本 BASE_COST" value={baseCost} onChange={setBaseCost} min={0} max={1000} step={0.01} />
            <NumberInput label="卷軸成本 SCROLL_COST" value={scrollCost} onChange={setScrollCost} min={0} max={1000} step={0.01} />
          </div>

          <div className="p-4 rounded-lg bg-white border space-y-3">
            <h2 className="font-semibold">功能說明</h2>
            <ul className="list-disc list-inside text-sm text-slate-600 space-y-1">
              <li>策略建議：系統會根據您目前的成功次數與失敗次數，智能建議是否繼續使用卷軸。例如：成功1次失敗1次時，系統會分析成本與成功機率，推薦最優的決策。</li>
              <li>期望計算：系統會根據設定的成功機率、最大嘗試次數、目標成功次數與相關成本，計算出達成目標所需的平均卷軸數量。例如：設定10次內要成功7次（10過7）或7次內成功5次（7過5）時，系統將顯示最經濟策略下的期望卷軸使用量。</li>
            </ul>
          </div>
        </section>

        <section className="lg:col-span-2 space-y-4">
          <div className="p-4 rounded-lg bg-white border space-y-3">
            <h2 className="font-semibold">最優策略表</h2>
            {result.strategy ? (
              <StrategyGrid
                strategy={result.strategy}
                maxTries={maxTries}
                simulator={sim}
                bestC={result.bestC}
                baseCost={baseCost}
                scrollCost={scrollCost}
              />
            ) : (
              <div className="text-sm text-slate-500">請確保 TARGET 小於 MAX_TRIES</div>
            )}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            <Stat label="達成目標的成本期望" value={Number.isFinite(result.bestFirstSuccessExp) ? result.bestFirstSuccessExp.toFixed(2) : '∞'} />
            <Stat label="一次成功機率" value={sim ? (sim.successProb * 100).toFixed(6) + '%' : '-'} />
            <Stat label="一次失敗機率" value={sim ? (sim.failProb * 100).toFixed(6) + '%' : '-'} />
          </div>
        </section>
      </main>

      <footer className="py-6 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} MapleScroll. 本工具寫著玩的
      </footer>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);