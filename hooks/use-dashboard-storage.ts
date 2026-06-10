"use client"

import * as React from "react"

import type {
  DashboardData,
  DayEntry,
  Habit,
  NutritionLog,
} from "@/types/dashboard"

const STORAGE_KEY = "regain-dashboard-v1"
const DEFAULT_TARGETS: NutritionLog = {
  calories: 2800,
  protein: 130,
}

const DEFAULT_HABITS: Habit[] = [
  {
    id: "magnesium",
    name: "Magnesium",
    time: "22:00",
    createdAt: new Date().toISOString(),
  },
  {
    id: "sleep-by-23",
    name: "Sleep by",
    time: "23:00",
    createdAt: new Date().toISOString(),
  },
  {
    id: "gym",
    name: "Gym",
    createdAt: new Date().toISOString(),
  },
]

function getDateKey(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")

  return `${year}-${month}-${day}`
}

function createTimestampForDateKey(dateKey: string, sourceDate = new Date()) {
  const hours = String(sourceDate.getHours()).padStart(2, "0")
  const minutes = String(sourceDate.getMinutes()).padStart(2, "0")
  const seconds = String(sourceDate.getSeconds()).padStart(2, "0")

  return `${dateKey}T${hours}:${minutes}:${seconds}`
}

function createDayEntry(date: string): DayEntry {
  return {
    date,
    completedHabitIds: [],
    nutrition: {
      calories: 0,
      protein: 0,
    },
    sleepSessions: [],
  }
}

function createInitialData(): DashboardData {
  const today = getDateKey()

  return {
    habits: DEFAULT_HABITS,
    days: {
      [today]: createDayEntry(today),
    },
    targets: DEFAULT_TARGETS,
  }
}

function normalizeData(data: DashboardData): DashboardData {
  const today = getDateKey()

  return {
    habits: data.habits ?? DEFAULT_HABITS,
    days: {
      ...data.days,
      [today]: data.days?.[today] ?? createDayEntry(today),
    },
    targets: data.targets ?? DEFAULT_TARGETS,
  }
}

function readStoredData(): DashboardData {
  if (typeof window === "undefined") {
    return createInitialData()
  }

  const stored = window.localStorage.getItem(STORAGE_KEY)

  if (!stored) {
    return createInitialData()
  }

  try {
    return normalizeData(JSON.parse(stored) as DashboardData)
  } catch {
    return createInitialData()
  }
}

function formatHabitLabel(habit: Habit) {
  return habit.time ? `${habit.name} ${habit.time}` : habit.name
}

export function useDashboardStorage() {
  const initialDateKey = getDateKey()
  const [data, setData] = React.useState<DashboardData>(() =>
    createInitialData()
  )
  const [selectedDateKey, setSelectedDateKey] = React.useState(initialDateKey)
  const [isLoaded, setIsLoaded] = React.useState(false)

  React.useEffect(() => {
    queueMicrotask(() => {
      setData(readStoredData())
      setIsLoaded(true)
    })
  }, [])

  React.useEffect(() => {
    if (!isLoaded) {
      return
    }

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  }, [data, isLoaded])

  const todayKey = getDateKey()
  const today = data.days[todayKey] ?? createDayEntry(todayKey)
  const selectedDay =
    data.days[selectedDateKey] ?? createDayEntry(selectedDateKey)
  const isSelectedToday = selectedDateKey === todayKey

  const updateDay = React.useCallback(
    (dateKey: string, updater: (entry: DayEntry) => DayEntry) => {
      setData((current) => {
        const currentEntry = current.days[dateKey] ?? createDayEntry(dateKey)

        return {
          ...current,
          days: {
            ...current.days,
            [dateKey]: updater(currentEntry),
          },
        }
      })
    },
    []
  )

  const updateSelectedDay = React.useCallback(
    (updater: (entry: DayEntry) => DayEntry) => {
      updateDay(selectedDateKey, updater)
    },
    [selectedDateKey, updateDay]
  )

  const shiftSelectedDate = React.useCallback((days: number) => {
    setSelectedDateKey((currentDateKey) => {
      const date = new Date(`${currentDateKey}T12:00:00`)
      date.setDate(date.getDate() + days)

      return getDateKey(date)
    })
  }, [])

  const selectToday = React.useCallback(() => {
    setSelectedDateKey(getDateKey())
  }, [])

  const addHabit = React.useCallback((name: string, time?: string) => {
    const trimmedName = name.trim()
    const trimmedTime = time?.trim()

    if (!trimmedName) {
      return
    }

    setData((current) => ({
      ...current,
      habits: [
        ...current.habits,
        {
          id: crypto.randomUUID(),
          name: trimmedName,
          time: trimmedTime || undefined,
          createdAt: new Date().toISOString(),
        },
      ],
    }))
  }, [])

  const deleteHabit = React.useCallback((habitId: string) => {
    setData((current) => ({
      ...current,
      habits: current.habits.filter((habit) => habit.id !== habitId),
      days: Object.fromEntries(
        Object.entries(current.days).map(([date, entry]) => [
          date,
          {
            ...entry,
            completedHabitIds: entry.completedHabitIds.filter(
              (id) => id !== habitId
            ),
          },
        ])
      ),
    }))
  }, [])

  const toggleHabit = React.useCallback(
    (habitId: string, checked: boolean) => {
      updateSelectedDay((entry) => {
        const completedHabitIds = checked
          ? Array.from(new Set([...entry.completedHabitIds, habitId]))
          : entry.completedHabitIds.filter((id) => id !== habitId)

        return {
          ...entry,
          completedHabitIds,
        }
      })
    },
    [updateSelectedDay]
  )

  const addNutrition = React.useCallback(
    (nutrition: NutritionLog) => {
      updateSelectedDay((entry) => ({
        ...entry,
        nutrition: {
          calories: Math.max(0, entry.nutrition.calories + nutrition.calories),
          protein: Math.max(0, entry.nutrition.protein + nutrition.protein),
        },
      }))
    },
    [updateSelectedDay]
  )

  const setNutrition = React.useCallback(
    (nutrition: NutritionLog) => {
      updateSelectedDay((entry) => ({
        ...entry,
        nutrition: {
          calories: Math.max(0, nutrition.calories),
          protein: Math.max(0, nutrition.protein),
        },
      }))
    },
    [updateSelectedDay]
  )

  const startSleep = React.useCallback(() => {
    updateSelectedDay((entry) => {
      const hasOpenSession = entry.sleepSessions.some(
        (session) => !session.endedAt
      )

      if (hasOpenSession) {
        return entry
      }

      return {
        ...entry,
        sleepSessions: [
          ...entry.sleepSessions,
          {
            id: crypto.randomUUID(),
            startedAt: createTimestampForDateKey(selectedDateKey),
          },
        ],
      }
    })
  }, [selectedDateKey, updateSelectedDay])

  const endSleep = React.useCallback(() => {
    updateSelectedDay((entry) => {
      const openSession = [...entry.sleepSessions]
        .reverse()
        .find((session) => !session.endedAt)

      if (!openSession) {
        return entry
      }

      const endedAt = createTimestampForDateKey(selectedDateKey)
      const normalizedEndedAt =
        new Date(endedAt).getTime() < new Date(openSession.startedAt).getTime()
          ? new Date(
              new Date(endedAt).getTime() + 24 * 60 * 60 * 1000
            ).toISOString()
          : endedAt

      return {
        ...entry,
        sleepSessions: entry.sleepSessions.map((session) =>
          session.id === openSession.id
            ? {
                ...session,
                endedAt: normalizedEndedAt,
              }
            : session
        ),
      }
    })
  }, [selectedDateKey, updateSelectedDay])

  const setSleepDuration = React.useCallback(
    (hours: number) => {
      updateSelectedDay((entry) => {
        if (!Number.isFinite(hours) || hours <= 0) {
          return {
            ...entry,
            sleepSessions: [],
          }
        }

        const startedAt = `${selectedDateKey}T23:00:00`
        const endedAt = new Date(
          new Date(startedAt).getTime() + hours * 60 * 60 * 1000
        ).toISOString()

        return {
          ...entry,
          sleepSessions: [
            {
              id: entry.sleepSessions[0]?.id ?? crypto.randomUUID(),
              startedAt,
              endedAt,
            },
          ],
        }
      })
    },
    [selectedDateKey, updateSelectedDay]
  )

  const getLastSevenDays = React.useCallback(() => {
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date()
      date.setDate(date.getDate() - (6 - index))

      const key = getDateKey(date)

      return {
        key,
        label: date.toLocaleDateString("en-US", { weekday: "short" }),
        isToday: key === todayKey,
        entry: data.days[key] ?? createDayEntry(key),
      }
    })
  }, [data.days, todayKey])

  return {
    data,
    today,
    todayKey,
    selectedDay,
    selectedDateKey,
    isSelectedToday,
    isLoaded,
    setSelectedDateKey,
    shiftSelectedDate,
    selectToday,
    addHabit,
    deleteHabit,
    toggleHabit,
    addNutrition,
    setNutrition,
    startSleep,
    endSleep,
    setSleepDuration,
    getLastSevenDays,
    formatHabitLabel,
  }
}
