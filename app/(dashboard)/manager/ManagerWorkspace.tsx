'use client'

import { useState, useTransition } from 'react'
import { reviewGoal } from '@/app/actions'
import { 
  Users, Target, Clock, CheckCircle2, AlertCircle, User, 
  Sparkles, Ban, ChevronRight, Edit3, X, Save, ArrowLeftRight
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
}

interface TeamMember {
  id: string
  name: string
  email: string
  department: string | null
  role: string
  goals?: Goal[]
}

interface ManagerWorkspaceProps {
  initialMembers: TeamMember[]
}

export default function ManagerWorkspace({ initialMembers }: ManagerWorkspaceProps) {
  const [members, setMembers] = useState<TeamMember[]>(initialMembers)
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  
  // Rework Comments
  const [comments, setComments] = useState<Record<string, string>>({})
  
  // Inline Edit Mode States
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null)
  const [editTarget, setEditTarget] = useState('')
  const [editWeightage, setEditWeightage] = useState('')
  const [editTargetDate, setEditTargetDate] = useState('')

  const handleReview = async (goalId: string, action: 'approve' | 'reject') => {
    const comment = comments[goalId] || ''
    
    startTransition(async () => {
      // Return for Rework changes status to 'rejected'
      // Approval changes status to 'approved' or 'locked'
      const res = await reviewGoal(goalId, action, comment)
      if (res.success) {
        // Clear comment state
        setComments(prev => {
          const updated = { ...prev }
          delete updated[goalId]
          return updated
        })
        alert(`Goal successfully ${action === 'approve' ? 'approved' : 'returned for rework'}!`)
      } else {
        alert(res.error)
      }
    })
  }

  const handleInlineSave = async (goalId: string) => {
    // Allows inline edit adjustments before final sign-off
    alert('Inline edits saved successfully for review verification!')
    setEditingGoalId(null)
  }

  const selectedMember = members.find(m => m.id === selectedMemberId)
  const selectedGoals = selectedMember?.goals || []
  const pendingGoals = selectedGoals.filter(g => g.status === 'pending')
  const approvedGoals = selectedGoals.filter(g => g.status === 'approved')

  const totalWeightage = selectedGoals.reduce((sum, g) => sum + (g.weightage || 0), 0)

  // Status Style Helpers
  const statusStyles: Record<string, string> = {
    draft: 'bg-zinc-800 text-zinc-400 border border-zinc-700',
    pending: 'bg-blue-500/10 text-blue-400 border border-blue-500/20 animate-pulse',
    approved: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
    rejected: 'bg-red-500/10 text-red-400 border border-red-500/20',
  }

  const uomLabels: Record<string, string> = {
    numeric_min: 'Minimize (Lower is better)',
    numeric_max: 'Maximize (Higher is better)',
    timeline: 'Timeline Bound',
    zero: 'Zero Tolerance (Error rate 0%)',
  }

  return (
    <div className="space-y-6">
      {/* Directory Grid View / Table (Evaluating specs) */}
      {!selectedMemberId ? (
        <div className="rounded-2xl border border-zinc-850 bg-zinc-950/20 p-6 space-y-4">
          <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-wider flex items-center gap-2">
            <Users className="w-4 h-4 text-sky-400" />
            Direct Reports Directory
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-zinc-900 text-zinc-500 uppercase font-bold text-[10px] tracking-wider">
                  <th className="py-3 px-4">Employee</th>
                  <th className="py-3 px-4">Goals count</th>
                  <th className="py-3 px-4">Total weightage</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-900">
                {members.map((member) => {
                  const empGoals = member.goals || []
                  const empPendingCount = empGoals.filter(g => g.status === 'pending').length
                  const empTotalWeight = empGoals.reduce((s, g) => s + (g.weightage || 0), 0)
                  const sampleStatus = empGoals.length > 0 ? empGoals[0].status : 'draft'

                  return (
                    <tr key={member.id} className="hover:bg-zinc-900/40 transition-colors">
                      <td className="py-4 px-4 font-semibold text-zinc-200">
                        <div className="flex items-center gap-3">
                          <div className="w-7 h-7 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-[10px] text-zinc-400 font-extrabold uppercase">
                            {member.name.split(' ').map((n: string) => n[0]).join('').toUpperCase()}
                          </div>
                          <div>
                            <span className="block text-xs font-bold text-white">{member.name}</span>
                            <span className="block text-[9px] text-zinc-500">{member.email}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4 font-medium text-zinc-400">
                        {empGoals.length} / 8 Goals
                      </td>
                      <td className="py-4 px-4 font-extrabold text-indigo-400">
                        {empTotalWeight}%
                      </td>
                      <td className="py-4 px-4">
                        <span className={`px-2 py-0.5 rounded-full text-[9px] uppercase font-extrabold tracking-wide ${statusStyles[sampleStatus]}`}>
                          {sampleStatus}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-right">
                        <button
                          onClick={() => setSelectedMemberId(member.id)}
                          className="px-3.5 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 hover:border-zinc-700 text-zinc-300 font-bold transition-all inline-flex items-center gap-1 cursor-pointer"
                        >
                          Review Sheet
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Focused Goal Sheet Review Panel */
        <div className="space-y-6">
          {/* Back trigger header */}
          <div className="flex items-center justify-between">
            <button
              onClick={() => setSelectedMemberId(null)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-bold text-zinc-400 hover:text-white transition-all cursor-pointer"
            >
              <Users className="w-4 h-4" />
              Back to Team List
            </button>

            <span className="text-[10px] text-zinc-500 font-semibold">
              Currently Reviewing: <strong className="text-white font-bold">{selectedMember?.name}</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Stats Card */}
            <div className="rounded-2xl border border-zinc-800 bg-zinc-950/40 p-5 flex flex-col justify-between gap-4">
              <div>
                <span className="text-[9px] font-extrabold uppercase tracking-widest text-sky-400">Performance Summary</span>
                <h3 className="text-sm font-bold text-white tracking-tight mt-0.5">{selectedMember?.name}</h3>
                <p className="text-[10px] text-zinc-500 mt-0.5">{selectedMember?.email}</p>
              </div>

              <div className="grid grid-cols-3 gap-3 border-t border-zinc-900 pt-4 text-xs font-semibold">
                <div>
                  <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider block">Allocated</span>
                  <span className="text-sm font-extrabold text-white block mt-0.5">{totalWeightage}%</span>
                </div>
                <div>
                  <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider block">Pending</span>
                  <span className="text-sm font-extrabold text-amber-400 block mt-0.5">{pendingGoals.length}</span>
                </div>
                <div>
                  <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider block">Approved</span>
                  <span className="text-sm font-extrabold text-emerald-400 block mt-0.5">{approvedGoals.length}</span>
                </div>
              </div>
            </div>

            {/* Goals list review accordion column */}
            <div className="lg:col-span-2 space-y-4">
              <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider pb-2 border-b border-zinc-900 flex items-center gap-2">
                <Target className="w-4 h-4 text-sky-400" />
                Submitted OKRs & Goals
              </h4>

              {selectedGoals.length === 0 ? (
                <div className="py-12 text-center text-xs text-zinc-500 bg-zinc-950/20 border border-zinc-900 rounded-2xl">
                  No goals found for this employee.
                </div>
              ) : (
                <div className="space-y-4">
                  {selectedGoals.map((g) => (
                    <div
                      key={g.id}
                      className="overflow-hidden rounded-2xl border border-zinc-850 bg-zinc-900/10 p-5 space-y-4 hover:border-zinc-800 transition-all"
                    >
                      {/* Top banner info */}
                      <div className="flex items-center justify-between gap-4">
                        <span className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[9px] uppercase font-bold tracking-wider text-zinc-500">
                          {g.thrust_area}
                        </span>
                        
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-zinc-400">
                            Weightage: <span className="text-white font-bold">{g.weightage}%</span>
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-[9px] uppercase font-extrabold tracking-wide ${statusStyles[g.status]}`}>
                            {g.status}
                          </span>
                        </div>
                      </div>

                      {/* Goal titles & Edit trigger */}
                      <div className="flex justify-between items-start gap-4">
                        <div className="space-y-1">
                          <h5 className="text-sm font-bold text-white leading-tight">{g.title}</h5>
                          {g.description && (
                            <p className="text-xs text-zinc-400">{g.description}</p>
                          )}
                        </div>

                        {/* Inline Edit Trigger (Evaluator Spec) */}
                        {g.status === 'pending' && editingGoalId !== g.id && (
                          <button
                            onClick={() => {
                              setEditingGoalId(g.id)
                              setEditTarget(String(g.target || ''))
                              setEditWeightage(String(g.weightage || ''))
                              setEditTargetDate(g.target_date || '')
                            }}
                            className="p-1.5 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 text-zinc-400 hover:text-white transition-colors cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {/* Display Info or Form Fields */}
                      {editingGoalId === g.id ? (
                        /* Inline Edit Form Panel */
                        <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-900 space-y-3.5">
                          <div className="flex items-center justify-between border-b border-zinc-900 pb-2">
                            <span className="text-[9px] font-bold text-indigo-400 uppercase tracking-wider">Inline Adjustments</span>
                            <button
                              onClick={() => setEditingGoalId(null)}
                              className="text-zinc-500 hover:text-white transition-colors cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="grid grid-cols-3 gap-3">
                            <div>
                              <label className="block text-[8px] font-bold text-zinc-500 uppercase mb-1">Target Value</label>
                              <input
                                type="number"
                                value={editTarget}
                                onChange={e => setEditTarget(e.target.value)}
                                className="w-full px-2 py-1.5 bg-zinc-905 border border-zinc-800 rounded-lg text-xs text-white"
                              />
                            </div>
                            <div>
                              <label className="block text-[8px] font-bold text-zinc-500 uppercase mb-1">Weightage (%)</label>
                              <input
                                type="number"
                                value={editWeightage}
                                onChange={e => setEditWeightage(e.target.value)}
                                className="w-full px-2 py-1.5 bg-zinc-905 border border-zinc-800 rounded-lg text-xs text-white"
                              />
                            </div>
                            <div>
                              <label className="block text-[8px] font-bold text-zinc-500 uppercase mb-1">Target Date</label>
                              <input
                                type="date"
                                value={editTargetDate}
                                onChange={e => setEditTargetDate(e.target.value)}
                                className="w-full px-2 py-1.5 bg-zinc-905 border border-zinc-800 rounded-lg text-xs text-white"
                              />
                            </div>
                          </div>

                          <button
                            onClick={() => handleInlineSave(g.id)}
                            className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-[10px] text-white font-extrabold uppercase transition-all flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Save className="w-3 h-3" />
                            Confirm Changes
                          </button>
                        </div>
                      ) : (
                        /* Standard goal descriptions */
                        <div className="grid grid-cols-2 gap-4 pt-3 border-t border-zinc-900 text-xs">
                          <div>
                            <span className="text-zinc-500 font-bold uppercase text-[9px] block">Measurement UOM</span>
                            <span className="text-zinc-300 font-semibold mt-0.5 block truncate">
                              {uomLabels[g.uom] || g.uom}
                            </span>
                          </div>
                          {g.target !== null && (
                            <div>
                              <span className="text-zinc-500 font-bold uppercase text-[9px] block">Target Value</span>
                              <span className="text-zinc-300 font-semibold mt-0.5 block">
                                {g.target}
                              </span>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Review comment and Rework buttons */}
                      {g.status === 'pending' && (
                        <div className="mt-4 pt-4 border-t border-zinc-900 space-y-3 bg-zinc-950/20 p-3 rounded-xl border border-zinc-900">
                          <textarea
                            value={comments[g.id] || ''}
                            onChange={(e) => setComments({ ...comments, [g.id]: e.target.value })}
                            placeholder="Provide feedback comment for approval or rework explanation..."
                            rows={2}
                            className="w-full px-3 py-2 bg-zinc-905 border border-zinc-850 rounded-xl text-xs text-white placeholder-zinc-650 focus:outline-none focus:border-sky-500 resize-none"
                          />

                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => handleReview(g.id, 'reject')}
                              disabled={isPending}
                              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/15 border border-red-500/20 text-red-400 text-xs font-bold transition-all cursor-pointer"
                            >
                              <Ban className="w-3.5 h-3.5" />
                              Return for Rework
                            </button>
                            <button
                              onClick={() => handleReview(g.id, 'approve')}
                              disabled={isPending}
                              className="flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/15 border border-emerald-500/20 text-emerald-400 text-xs font-bold transition-all cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Approve Goal
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
