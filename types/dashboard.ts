export type Habit = {
  id: string
  name: string
  time?: string
  createdAt: string
}

export type NutritionLog = {
  calories: number
  protein: number
}

export type SleepSession = {
  id: string
  startedAt: string
  endedAt?: string
}

export type DayEntry = {
  date: string
  completedHabitIds: string[]
  nutrition: NutritionLog
  sleepSessions: SleepSession[]
}

export type DashboardData = {
  habits: Habit[]
  days: Record<string, DayEntry>
  targets: NutritionLog
}

export type FoodAnalysisResult = NutritionLog
