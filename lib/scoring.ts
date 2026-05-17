interface Goal {
  uom: string
  target: number | null
  target_date: string | null
}

/**
 * Computes progress score based on Goal parameters, UOM type and actual value logged.
 */
export function computeScore(goal: Goal, actual: number, actualDate?: string): number {
  const target = goal.target ?? 0

  switch (goal.uom) {
    case 'numeric_min': // Lower is better (e.g. TAT, Cost, Errors)
      if (actual <= 0) return 0
      return Math.min((target / actual) * 100, 100)

    case 'numeric_max': // Higher is better (e.g. Sales, CSAT, Pipeline)
      if (target <= 0) return 0
      return Math.min((actual / target) * 100, 100)

    case 'timeline': // Date-based completion
      if (!actualDate || !goal.target_date) return 0
      const deadline = new Date(goal.target_date)
      const completed = new Date(actualDate)
      return completed <= deadline ? 100 : 0

    case 'zero': // Zero tolerance (0 = Success, else 0%)
      return actual === 0 ? 100 : 0

    default:
      return 0
  }
}

/**
 * Automatically determines the active check-in quarter window based on current calendar month
 */
export function getCurrentQuarter(): string {
  const month = new Date().getMonth() + 1
  if (month >= 7 && month <= 9) return 'Q1' // July - Sept
  if (month >= 10 && month <= 12) return 'Q2' // Oct - Dec
  if (month >= 1 && month <= 3) return 'Q3' // Jan - Mar
  if (month >= 4 && month <= 6) return 'Q4' // Apr - Jun
  return 'Q1'
}
