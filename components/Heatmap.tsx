'use client'

import { Sparkles, Grid } from 'lucide-react'

interface HeatmapRow {
  name: string
  q1: number
  q2: number
  q3: number
  q4: number
}

const HEATMAP_DATA: HeatmapRow[] = [
  { name: 'Rahul Employee', q1: 95, q2: 78, q3: 82, q4: 90 },
  { name: 'Priya Manager',  q1: 88, q2: 92, q3: 85, q4: 93 },
  { name: 'HR Admin',      q1: 60, q2: 72, q3: 79, q4: 85 },
  { name: 'Sarah Director', q1: 45, q2: 55, q3: 70, q4: 82 },
]

function ScoreCell({ score }: { score: number }) {
  // Enforces requested color-intensity matrix styles
  const bg = score >= 90 ? '#1D9E75' : score >= 70 ? '#EF9F27'
    : score >= 50 ? '#D85A30' : '#E24B4A'
  
  return (
    <div 
      style={{ background: bg, opacity: 0.7 + score / 500 }}
      className="w-14 h-10 rounded-xl flex items-center justify-center text-white text-xs font-extrabold shadow-[0_2px_8px_rgba(0,0,0,0.15)] hover:scale-[1.03] transition-transform"
    >
      {Math.round(score)}%
    </div>
  )
}

export default function Heatmap() {
  return (
    <div className="bg-zinc-950 p-6 rounded-2xl border border-zinc-900 space-y-4">
      <div className="flex items-center gap-2 border-b border-zinc-900 pb-3">
        <Sparkles className="w-4.5 h-4.5 text-emerald-400" />
        <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
          Quarterly Completion Heatmap
        </h3>
      </div>

      <div className="space-y-4">
        {/* Heatmap header grid */}
        <div className="grid grid-cols-5 gap-4 text-center text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
          <div className="text-left pl-2">Employee</div>
          <div>Q1 (July)</div>
          <div>Q2 (Oct)</div>
          <div>Q3 (Jan)</div>
          <div>Q4 (Apr)</div>
        </div>

        {/* Heatmap rows */}
        <div className="space-y-2.5">
          {HEATMAP_DATA.map((row, i) => (
            <div 
              key={i} 
              className="grid grid-cols-5 gap-4 items-center bg-zinc-900/10 border border-zinc-900 p-3 rounded-2xl hover:border-zinc-800 transition-colors"
            >
              <div className="text-left font-bold text-zinc-300 truncate text-xs pl-2">
                {row.name}
              </div>
              <div className="flex justify-center"><ScoreCell score={row.q1} /></div>
              <div className="flex justify-center"><ScoreCell score={row.q2} /></div>
              <div className="flex justify-center"><ScoreCell score={row.q3} /></div>
              <div className="flex justify-center"><ScoreCell score={row.q4} /></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
