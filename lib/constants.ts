import { CheckSquare, Target } from "lucide-react"

export const INITIAL_RECURRENCE_RULE = 'every day'
export const INITIAL_DUE = 'today'

export const RECURRENCE_RULE_MAP: { [key: string]: string } = {
  'daily': 'FREQ=DAILY',
  'weekly': 'FREQ=WEEKLY',
  'monthly': 'FREQ=MONTHLY',
  'yearly': 'FREQ=YEARLY',
  '': 'invalid',
}

export const DUE_MAP: { [key: string]: string } = {
  'tom': 'tomorrow',
  'tod': 'today',
  'yes': 'yesterday',
}

export const HabitIcon = Target
export const TaskIcon = CheckSquare;
export const QUICK_DATES = [
  { labelKey: 'today', value: 'today' },
  { labelKey: 'tomorrow', value: 'tomorrow' },
  { labelKey: 'monday', value: 'this monday' },
  { labelKey: 'tuesday', value: 'this tuesday' },
  { labelKey: 'wednesday', value: 'this wednesday' },
  { labelKey: 'thursday', value: 'this thursday' },
  { labelKey: 'friday', value: 'this friday' },
  { labelKey: 'saturday', value: 'this saturday' },
  { labelKey: 'sunday', value: 'this sunday' },
] as const

export const QUICK_DUE_OPTIONS = QUICK_DATES

export const MAX_COIN_LIMIT = 9999