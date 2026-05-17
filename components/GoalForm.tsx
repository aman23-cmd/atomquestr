'use client'

import { useState } from 'react'
import { Target, Award, Plus, Sparkles, ShieldAlert, FileText, Calendar } from 'lucide-react'

const THRUST_AREAS = [
  'Revenue Growth',
  'Customer Satisfaction',
  'Operational Efficiency',
  'People Development',
  'Innovation'
]

const UOM_TYPES = [
  { value: 'numeric_max', label: 'Numeric (Higher is better - Sales/CSAT)' },
  { value: 'numeric_min', label: 'Numeric (Lower is better - Cost/TAT)' },
  { value: 'timeline',    label: 'Timeline (Date-based)' },
  { value: 'zero',        label: 'Zero-based (0 = Success/Accidents)' },
]

interface Goal {
  id: string
  thrust_area: string
  title: string
  description: string | null
  uom: string
  target: number | null
  target_date: string | null
  weightage: number
  status: string
}

interface GoalFormProps {
  goals: Goal[]
  onAdd: (form: {
    thrust_area: string
    title: string
    description: string
    uom: string
    target: string
    target_date: string
    weightage: string
  }) => void
}

export function GoalForm({ goals, onAdd }: GoalFormProps) {
  const [form, setForm] = useState({
    thrust_area: '',
    title: '',
    description: '',
    uom: 'numeric_max',
    target: '',
    target_date: '',
    weightage: '20'
  })
  const [error, setError] = useState<string | null>(null)

  const totalWeight = goals.reduce((s, g) => s + Number(g.weightage), 0)
  const remaining = 100 - totalWeight

  const validate = () => {
    if (goals.length >= 8) return 'Max 8 goals allowed per employee cycle.'
    
    const weightNum = Number(form.weightage)
    if (isNaN(weightNum) || weightNum < 10) return 'Minimum weightage is 10% per goal.'
    if (weightNum > 100) return 'Maximum weightage is 100%.'
    if (totalWeight + weightNum > 100) return `Only ${remaining}% remaining weightage is allowed.`
    
    if (!form.title) return 'Please enter a goal title.'
    if (!form.thrust_area) return 'Please select a valid Thrust Area.'
    
    return null
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    const err = validate()
    if (err) {
      setError(err)
      return
    }

    onAdd({ ...form })
    // Reset form
    setForm({
      thrust_area: '',
      title: '',
      description: '',
      uom: 'numeric_max',
      target: '',
      target_date: '',
      weightage: '20'
    })
  }

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-2 pb-4 border-b border-zinc-900">
        <Sparkles className="w-5 h-5 text-indigo-400 animate-pulse" />
        <div>
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">Configure Dynamic OKR</h3>
          <p className="text-[10px] text-zinc-500 mt-0.5">Enforces active business guardrails (Max 8 goals, Min 10% Weightage).</p>
        </div>
      </div>

      {/* Error Panel */}
      {error && (
        <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-3.5 text-xs font-semibold text-red-400 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4" />
          {error}
        </div>
      )}

      {/* Weightage Progress Bar Panel */}
      <div className="space-y-2">
        <div className="flex justify-between text-xs font-semibold">
          <span className="text-zinc-400">Total Allocated Weightage</span>
          <span className={remaining === 0 ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}>
            {remaining}% remaining
          </span>
        </div>
        <div className="relative w-full h-2.5 rounded-full bg-zinc-900 overflow-hidden border border-zinc-800">
          <div
            className={`h-full rounded-full transition-all duration-300 bg-gradient-to-r from-violet-600 to-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.5)]`}
            style={{ width: `${Math.min(totalWeight, 100)}%` }}
          />
        </div>
        <div className="flex justify-between text-[10px] text-zinc-500 font-medium">
          <span>{totalWeight}% Allocated</span>
          <span>Max 100%</span>
        </div>
      </div>

      {/* Fields */}
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Thrust Area Select */}
        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
            Thrust Area *
          </label>
          <select
            value={form.thrust_area}
            onChange={e => setForm({...form, thrust_area: e.target.value})}
            className="w-full px-3 py-2.5 bg-zinc-900 border border-zinc-805 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500"
          >
            <option value="">Select Thrust Area</option>
            {THRUST_AREAS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>

        {/* Goal Title */}
        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
            Goal Title *
          </label>
          <input
            type="text"
            required
            placeholder="Increase quarterly conversion metrics..."
            value={form.title}
            onChange={e => setForm({...form, title: e.target.value})}
            className="w-full px-3 py-2.5 bg-zinc-900 border border-zinc-805 rounded-xl text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-indigo-500"
          />
        </div>

        {/* Goal Description */}
        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
            Description
          </label>
          <textarea
            placeholder="Outline concrete targets, milestones, and steps..."
            value={form.description}
            onChange={e => setForm({...form, description: e.target.value})}
            rows={2}
            className="w-full px-3 py-2 bg-zinc-900 border border-zinc-805 rounded-xl text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-indigo-500 resize-none"
          />
        </div>

        {/* Measurement and Target UOM */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
              Metric UoM *
            </label>
            <select
              value={form.uom}
              onChange={e => setForm({...form, uom: e.target.value})}
              className="w-full px-3 py-2.5 bg-zinc-900 border border-zinc-805 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500"
            >
              {UOM_TYPES.map(u => <option key={u.value} value={u.value}>{u.label}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
              Target Value {form.uom === 'zero' && '(Locked at 0)'}
            </label>
            <input
              type="number"
              disabled={form.uom === 'zero'}
              placeholder={form.uom === 'zero' ? '0' : '95, 200, etc.'}
              value={form.uom === 'zero' ? '' : form.target}
              onChange={e => setForm({...form, target: e.target.value})}
              className="w-full px-3 py-2.5 bg-zinc-900 border border-zinc-805 rounded-xl text-xs text-white placeholder-zinc-650 focus:outline-none focus:border-indigo-500 disabled:opacity-50"
            />
          </div>
        </div>

        {/* Target date and Weightage */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
              Target Date
            </label>
            <input
              type="date"
              value={form.target_date}
              onChange={e => setForm({...form, target_date: e.target.value})}
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-805 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
              Weightage % (Min 10%)
            </label>
            <input
              type="number"
              min={10}
              max={remaining}
              required
              placeholder="20"
              value={form.weightage}
              onChange={e => setForm({...form, weightage: e.target.value})}
              className="w-full px-3 py-2.5 bg-zinc-900 border border-zinc-805 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={remaining < 10}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-xs font-bold transition-all shadow-[0_4px_15px_rgba(99,102,241,0.2)] disabled:opacity-50 disabled:pointer-events-none cursor-pointer flex items-center justify-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          Add Goal
        </button>
      </form>
    </div>
  )
}
