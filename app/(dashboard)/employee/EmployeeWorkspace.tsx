'use client'

import { useState, useTransition, useEffect } from 'react'
import { createGoal, deleteGoal, submitGoalsForReview, submitCheckIn } from '@/app/actions'
import { computeScore, getCurrentQuarter } from '@/lib/scoring'
import { GoalForm } from '@/components/GoalForm'
import { 
  Plus, Trash2, Send, Target, Award, Calendar, AlertCircle, X, 
  ShieldAlert, Sparkles, CheckCircle2, ChevronRight, Activity, Clock
} from 'lucide-react'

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
  is_shared?: boolean
  shared_by?: string
}

interface EmployeeWorkspaceProps {
  initialGoals: Goal[]
  activeCycle: {
    id: string
    year: number
    phase: string
  } | null
}

export default function EmployeeWorkspace({ initialGoals, activeCycle }: EmployeeWorkspaceProps) {
  const [goals, setGoals] = useState<Goal[]>(initialGoals)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isPending, startTransition] = useTransition()
  
  // Check-in States
  const [activeCheckinGoal, setActiveCheckinGoal] = useState<Goal | null>(null)
  const [checkinActual, setCheckinActual] = useState('')
  const [checkinDate, setCheckinDate] = useState(new Date().toISOString().split('T')[0])
  const [liveScore, setLiveScore] = useState(0)

  // Enforce active check-in quarter prominently
  const activeQuarter = getCurrentQuarter()
  const displayQuarterLabel = activeQuarter === 'Q1' ? 'Q1 (July Window)' 
    : activeQuarter === 'Q2' ? 'Q2 (October Window)'
    : activeQuarter === 'Q3' ? 'Q3 (January Window)'
    : 'Q4 (April Window)'

  // Sync state with prop updates
  useEffect(() => {
    setGoals(initialGoals)
  }, [initialGoals])

  // Recalculate dynamic auto-scores as user types actual value
  useEffect(() => {
    if (activeCheckinGoal) {
      const actVal = Number(checkinActual)
      if (isNaN(actVal)) {
        setLiveScore(0)
      } else {
        const calculated = computeScore(
          {
            uom: activeCheckinGoal.uom,
            target: activeCheckinGoal.target,
            target_date: activeCheckinGoal.target_date
          },
          actVal,
          checkinDate
        )
        setLiveScore(calculated)
      }
    }
  }, [checkinActual, checkinDate, activeCheckinGoal])

  // Calculate sum of weights
  const totalWeightage = goals.reduce((sum, g) => sum + (g.weightage || 0), 0)
  const isSubmissionReady = totalWeightage === 100 && goals.some(g => g.status === 'draft')

  const handleAddGoalDirectly = async (formPayload: any) => {
    const formData = new FormData()
    formData.append('thrustArea', formPayload.thrust_area)
    formData.append('title', formPayload.title)
    formData.append('description', formPayload.description)
    formData.append('uom', formPayload.uom)
    formData.append('target', formPayload.target)
    formData.append('targetDate', formPayload.target_date)
    formData.append('weightage', formPayload.weightage)

    startTransition(async () => {
      const res = await createGoal(null, formData)
      if (res && !res.success) {
        alert(res.error)
      } else {
        setIsModalOpen(false)
      }
    })
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this draft goal?')) return

    startTransition(async () => {
      const res = await deleteGoal(id)
      if (res && res.error) {
        alert(res.error)
      }
    })
  }

  const handleSubmitCycle = async () => {
    if (!confirm('Are you ready to submit your goals for manager review? Once submitted, they cannot be edited.')) return

    startTransition(async () => {
      const res = await submitGoalsForReview()
      if (!res.success) {
        alert(res.error)
      } else {
        alert('Your goals have been successfully submitted for review!')
      }
    })
  }

  const handleCheckinSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeCheckinGoal) return

    const actualVal = Number(checkinActual)
    if (isNaN(actualVal)) {
      alert('Please enter a valid numeric actual achievement.')
      return
    }

    startTransition(async () => {
      // Determine progress state based on dynamic score bounds
      const progressStatus = liveScore >= 100 ? 'completed' : liveScore > 0 ? 'on_track' : 'not_started'
      const res = await submitCheckIn(activeCheckinGoal.id, activeQuarter as any, actualVal, progressStatus, checkinDate)
      
      if (!res.success) {
        alert(res.error)
      } else {
        alert(`Check-in logged successfully! Auto-calculated progress score: ${Math.round(liveScore)}%`)
        setActiveCheckinGoal(null)
        setCheckinActual('')
      }
    })
  }

  // Helpers
  const uomLabels: Record<string, string> = {
    numeric_min: 'Minimize (Lower is better)',
    numeric_max: 'Maximize (Higher is better)',
    timeline: 'Timeline Bound',
    zero: 'Zero Tolerance (Error rate 0%)',
  }

  const statusStyles: Record<string, string> = {
    draft: 'bg-zinc-800 text-zinc-400 border border-zinc-700',
    pending: 'bg-blue-500/10 text-blue-400 border border-blue-500/20 animate-pulse',
    approved: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
    rejected: 'bg-red-500/10 text-red-400 border border-red-500/20',
  }

  return (
    <div className="space-y-6">
      {/* Active Weightage Visual Tracker */}
      <div className="rounded-2xl border border-zinc-800/80 bg-zinc-950/40 p-6 flex flex-col gap-4">
        {/* Prominent Active Check-in Window Indicator */}
        <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-violet-600/10 text-violet-400 border border-violet-500/20 text-xs font-semibold">
          <Clock className="w-4.5 h-4.5 animate-pulse text-violet-400" />
          <span>Active Operations Window: <strong className="text-white font-bold">{displayQuarterLabel}</strong></span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-2">
          <div>
            <h3 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
              <Award className="w-4.5 h-4.5 text-emerald-400" />
              Weightage Allocation Tracker
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              Goal targets must add up to exactly **100%** to submit for manager sign-off.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-2xl font-extrabold text-white tracking-tight">
              {totalWeightage}%
              <span className="text-zinc-650 text-sm font-normal"> / 100%</span>
            </span>

            {/* Submit Button */}
            {isSubmissionReady ? (
              <button
                onClick={handleSubmitCycle}
                disabled={isPending}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold transition-all shadow-[0_4px_15px_rgba(16,185,129,0.2)] hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                Submit Goals
              </button>
            ) : totalWeightage === 100 ? (
              <div className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-semibold">
                <CheckCircle2 className="w-4 h-4" />
                Submitted
              </div>
            ) : (
              <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 text-xs font-semibold">
                <AlertCircle className="w-4 h-4" />
                Need {100 - totalWeightage}% more
              </div>
            )}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="relative w-full h-3 rounded-full bg-zinc-900 overflow-hidden border border-zinc-800">
          <div
            className={`h-full rounded-full transition-all duration-500 bg-gradient-to-r from-violet-600 to-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.5)]`}
            style={{ width: `${totalWeightage}%` }}
          />
        </div>
      </div>

      {/* Grid of Goals */}
      <div className="rounded-2xl border border-zinc-800/80 bg-zinc-950/20 p-6">
        <div className="flex items-center justify-between border-b border-zinc-800/80 pb-4 mb-5">
          <h3 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
            <Target className="w-4.5 h-4.5 text-violet-400" />
            Allocated Goals ({goals.length})
          </h3>
          
          {totalWeightage < 100 && activeCycle && goals.length < 8 && (
            <button
              onClick={() => {
                setIsModalOpen(true)
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-805 hover:border-zinc-700 text-xs text-zinc-200 font-semibold hover:text-white transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Goal
            </button>
          )}
        </div>

        {goals.length === 0 ? (
          <div className="py-16 text-center max-w-sm mx-auto">
            <div className="w-12 h-12 rounded-full bg-zinc-900/60 border border-zinc-800 flex items-center justify-center text-zinc-500 mb-4 mx-auto">
              <Target className="w-6 h-6" />
            </div>
            <h4 className="text-sm font-bold text-zinc-200">No goals drafted</h4>
            <p className="text-xs text-zinc-500 mt-1">
              Add individual goals corresponding to your thrust areas. Drafts can be deleted and edited freely.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {goals.map((g) => (
              <div
                key={g.id}
                className="relative overflow-hidden rounded-2xl border border-zinc-800/60 bg-zinc-950/30 p-5 flex flex-col justify-between hover:border-zinc-700 transition-all group"
              >
                {/* Visual Glow for Cards */}
                <div className="absolute top-[-20%] right-[-10%] w-[120px] h-[120px] rounded-full bg-violet-600/5 blur-[30px] pointer-events-none" />

                <div className="space-y-3">
                  {/* Shared Goal Info Badge (Phase 3 Requirement) */}
                  {g.is_shared && (
                    <div className="bg-sky-500/10 border border-sky-500/20 p-2.5 rounded-xl text-[10px] text-sky-400 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Shared departmental KPI (Title & Target set by admin)</span>
                    </div>
                  )}

                  <div className="flex items-start justify-between gap-4">
                    <span className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800/80 text-[9px] uppercase font-bold tracking-wider text-zinc-400">
                      {g.thrust_area}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[9px] uppercase font-extrabold tracking-wide ${statusStyles[g.status]}`}>
                      {g.status}
                    </span>
                  </div>

                  <div>
                    <h4 className="text-sm font-bold text-white group-hover:text-violet-400 transition-colors">
                      {g.title}
                    </h4>
                    {g.description && (
                      <p className="text-xs text-zinc-500 mt-1 line-clamp-2">{g.description}</p>
                    )}
                  </div>

                  {/* Metrics details */}
                  <div className="grid grid-cols-2 gap-3 pt-3 border-t border-zinc-900 text-[11px]">
                    <div>
                      <span className="text-zinc-500 block uppercase font-bold tracking-wide">UOM Type</span>
                      <span className="text-zinc-300 font-semibold mt-0.5 block truncate">
                        {uomLabels[g.uom] || g.uom}
                      </span>
                    </div>
                    {g.target !== null && (
                      <div>
                        <span className="text-zinc-500 block uppercase font-bold tracking-wide">Target Val</span>
                        <span className="text-zinc-300 font-semibold mt-0.5 block">
                          {g.target}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-3.5 border-t border-zinc-900/60 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-indigo-400" />
                    <span className="text-xs text-zinc-400">
                      Weightage: <span className="text-white font-bold">{g.weightage}%</span>
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Log Checkin Trigger (Phase 2 Requirement) */}
                    {g.status === 'approved' && (
                      <button
                        onClick={() => {
                          setActiveCheckinGoal(g)
                          setCheckinActual('')
                        }}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-violet-600/10 hover:bg-violet-600/20 border border-violet-500/20 text-xs font-bold text-violet-400 hover:text-white transition-all cursor-pointer"
                      >
                        <Activity className="w-3.5 h-3.5" />
                        Log Actual
                      </button>
                    )}

                    {/* Trash delete button (only for drafts) */}
                    {g.status === 'draft' && !g.is_shared && (
                      <button
                        onClick={() => handleDelete(g.id)}
                        disabled={isPending}
                        className="p-2 rounded-lg bg-zinc-900 hover:bg-red-500/10 border border-zinc-800 hover:border-red-500/20 text-zinc-500 hover:text-red-400 transition-all cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Goal Drafting Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-[500px] overflow-hidden animate-fadeIn">
            {/* Embedded custom GoalForm enforcing validation constraints */}
            <div className="relative">
              <button
                onClick={() => setIsModalOpen(false)}
                className="absolute top-6 right-6 z-10 p-1.5 rounded-lg hover:bg-zinc-900 text-zinc-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4.5 h-4.5" />
              </button>
              <GoalForm goals={goals} onAdd={handleAddGoalDirectly} />
            </div>
          </div>
        </div>
      )}

      {/* Log Checkin Modal */}
      {activeCheckinGoal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-[450px] rounded-3xl border border-white/[0.08] bg-zinc-950 p-6 shadow-[0_20px_50px_rgba(0,0,0,0.8)] overflow-hidden animate-fadeIn space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-900 pb-4">
              <div className="flex items-center gap-2">
                <Activity className="w-4.5 h-4.5 text-violet-400" />
                <div>
                  <h3 className="text-sm font-bold text-white tracking-tight">Submit Quarterly Check-in</h3>
                  <span className="text-[10px] text-zinc-500 font-semibold">{displayQuarterLabel}</span>
                </div>
              </div>
              <button
                onClick={() => setActiveCheckinGoal(null)}
                className="p-1 rounded-lg hover:bg-zinc-900 text-zinc-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-zinc-900/40 border border-zinc-800 p-3.5 rounded-2xl space-y-1.5">
              <span className="text-[9px] font-extrabold uppercase tracking-wider text-zinc-500">Goal Objective</span>
              <h4 className="text-xs font-bold text-white leading-tight">{activeCheckinGoal.title}</h4>
              <p className="text-[10px] text-indigo-400">Target Metric: {activeCheckinGoal.target ?? 'Zero'} UoM: {activeCheckinGoal.uom}</p>
            </div>

            <form onSubmit={handleCheckinSubmit} className="space-y-4">
              {/* Actual inputs */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Actual Achievement Value *
                </label>
                <input
                  type="number"
                  required
                  placeholder="Enter numeric value..."
                  value={checkinActual}
                  onChange={e => setCheckinActual(e.target.value)}
                  className="w-full px-3 py-2.5 bg-zinc-900 border border-zinc-805 rounded-xl text-xs text-white placeholder-zinc-650 focus:outline-none focus:border-indigo-500"
                />
              </div>

              {/* Date Input for Timeline bounded */}
              {activeCheckinGoal.uom === 'timeline' && (
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                    Completion Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={checkinDate}
                    onChange={e => setCheckinDate(e.target.value)}
                    className="w-full px-3 py-2 bg-zinc-900 border border-zinc-805 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              )}

              {/* Real-time score compute box (Evaluating specs) */}
              <div className="p-3.5 rounded-2xl bg-violet-600/5 border border-violet-500/10 flex items-center justify-between">
                <div>
                  <span className="text-[9px] font-extrabold text-zinc-500 uppercase tracking-wider block">Calculated Rating</span>
                  <span className="text-xs text-zinc-400 mt-0.5 block">Formula matching UoM logic</span>
                </div>
                <span className="text-xl font-extrabold text-violet-400">
                  {Math.round(liveScore)}%
                  <span className="text-[10px] font-semibold text-zinc-600 block text-right">Score</span>
                </span>
              </div>

              <div className="pt-4 border-t border-zinc-900 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setActiveCheckinGoal(null)}
                  className="px-4 py-2.5 rounded-xl border border-zinc-800 hover:bg-zinc-900 text-xs text-zinc-400 hover:text-white transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-xs font-bold transition-all shadow-[0_4px_15px_rgba(99,102,241,0.2)] cursor-pointer"
                >
                  {isPending ? 'Submitting...' : 'Log Progress'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
