"use client"

import * as React from "react"
import {
  BedDoubleIcon,
  BrainIcon,
  CalendarDaysIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  FlameIcon,
  PlusIcon,
  Trash2Icon,
  UtensilsIcon,
} from "lucide-react"
import { toast } from "sonner"

import { analyzeFood } from "@/actions/analyze-food"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import type { useDashboardStorage } from "@/hooks/use-dashboard-storage"

type DashboardStore = ReturnType<typeof useDashboardStorage>

type TodayViewProps = {
  store: DashboardStore
}

function progressPercent(value: number, target: number) {
  if (!target) {
    return 0
  }

  return Math.min(100, Math.round((value / target) * 100))
}

function formatSleepDuration(startedAt: string, endedAt?: string) {
  const start = new Date(startedAt).getTime()
  const end = endedAt ? new Date(endedAt).getTime() : Date.now()
  const totalMinutes = Math.max(0, Math.round((end - start) / 60000))
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60

  return `${hours}h ${minutes}m`
}

function getTotalSleepHours(
  sleepSessions: DashboardStore["selectedDay"]["sleepSessions"]
) {
  const totalMinutes = sleepSessions.reduce((sum, session) => {
    if (!session.endedAt) {
      return sum
    }

    const startedAt = new Date(session.startedAt).getTime()
    const endedAt = new Date(session.endedAt).getTime()

    return sum + Math.max(0, Math.round((endedAt - startedAt) / 60000))
  }, 0)

  return totalMinutes / 60
}

function formatSelectedDate(dateKey: string) {
  return new Date(`${dateKey}T12:00:00`).toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  })
}

export function TodayView({ store }: TodayViewProps) {
  const [isHabitDialogOpen, setIsHabitDialogOpen] = React.useState(false)
  const [habitName, setHabitName] = React.useState("")
  const [habitTime, setHabitTime] = React.useState("")
  const [mealDescription, setMealDescription] = React.useState("")
  const [mealImage, setMealImage] = React.useState<File | null>(null)
  const [isAnalyzing, setIsAnalyzing] = React.useState(false)

  const openSleepSession = store.selectedDay.sleepSessions.find(
    (session) => !session.endedAt
  )
  const latestSleepSession = [...store.selectedDay.sleepSessions].reverse()[0]
  const totalSleepHours = getTotalSleepHours(store.selectedDay.sleepSessions)
  const caloriesPercent = progressPercent(
    store.selectedDay.nutrition.calories,
    store.data.targets.calories
  )
  const proteinPercent = progressPercent(
    store.selectedDay.nutrition.protein,
    store.data.targets.protein
  )

  function handleAddHabit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    store.addHabit(habitName, habitTime)
    setHabitName("")
    setHabitTime("")
    setIsHabitDialogOpen(false)
  }

  function handleNutritionChange(field: "calories" | "protein", value: string) {
    store.setNutrition({
      ...store.selectedDay.nutrition,
      [field]: Number(value) || 0,
    })
  }

  async function handleAnalyzeMeal(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsAnalyzing(true)

    try {
      const formData = new FormData()
      formData.set("description", mealDescription)

      if (mealImage) {
        formData.set("image", mealImage)
      }

      const result = await analyzeFood(formData)
      store.addNutrition(result)
      setMealDescription("")
      setMealImage(null)
      event.currentTarget.reset()
      toast.success(
        `Added ${result.calories} kcal and ${result.protein}g protein`
      )
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not analyze this meal"
      )
    } finally {
      setIsAnalyzing(false)
    }
  }

  return (
    <div className="grid gap-4">
      <Card>
        <CardHeader className="gap-3">
          <div className="grid gap-3 sm:flex sm:items-start sm:justify-between">
            <div>
              <CardTitle>
                {store.isSelectedToday
                  ? "Today"
                  : formatSelectedDate(store.selectedDateKey)}
              </CardTitle>
              <CardDescription>
                Enter habits, sleep, calories, and protein for any day.
              </CardDescription>
            </div>
            <div className="grid gap-2 sm:flex sm:justify-end">
              <div className="flex gap-1">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Previous day"
                  onClick={() => store.shiftSelectedDate(-1)}
                >
                  <ChevronLeftIcon />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Next day"
                  onClick={() => store.shiftSelectedDate(1)}
                >
                  <ChevronRightIcon />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={store.selectToday}
                  disabled={store.isSelectedToday}
                >
                  Today
                </Button>
              </div>
              <div className="relative flex-1 sm:w-40 sm:flex-none">
                <CalendarDaysIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="date"
                  value={store.selectedDateKey}
                  onChange={(event) => {
                    if (event.target.value) {
                      store.setSelectedDateKey(event.target.value)
                    }
                  }}
                  className="pl-8"
                  aria-label="Selected date"
                />
              </div>
              <Dialog
                open={isHabitDialogOpen}
                onOpenChange={setIsHabitDialogOpen}
              >
                <DialogTrigger asChild>
                  <Button size="sm" className="h-8">
                    <PlusIcon />
                    Habit
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <form onSubmit={handleAddHabit}>
                    <DialogHeader>
                      <DialogTitle>Add habit</DialogTitle>
                      <DialogDescription>
                        Add a daily habit and an optional target time.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-3 py-4">
                      <Input
                        required
                        placeholder="Gym"
                        value={habitName}
                        onChange={(event) => setHabitName(event.target.value)}
                      />
                      <Input
                        type="time"
                        value={habitTime}
                        onChange={(event) => setHabitTime(event.target.value)}
                      />
                    </div>
                    <DialogFooter>
                      <Button type="submit">Add habit</Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </CardHeader>
        <CardContent className="grid gap-3">
          {store.data.habits.map((habit) => {
            const isCompleted = store.selectedDay.completedHabitIds.includes(
              habit.id
            )

            return (
              <div
                key={habit.id}
                className="flex items-center gap-3 rounded-lg border bg-background p-3"
              >
                <Checkbox
                  checked={isCompleted}
                  onCheckedChange={(checked) =>
                    store.toggleHabit(habit.id, checked === true)
                  }
                  aria-label={`Toggle ${store.formatHabitLabel(habit)}`}
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">
                    {habit.name}
                  </div>
                  {habit.time ? (
                    <div className="text-xs text-muted-foreground">
                      Target {habit.time}
                    </div>
                  ) : null}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Delete ${habit.name}`}
                  onClick={() => store.deleteHabit(habit.id)}
                >
                  <Trash2Icon />
                </Button>
              </div>
            )
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BedDoubleIcon className="size-4" />
            Sleep
          </CardTitle>
          <CardDescription>
            {openSleepSession
              ? `Sleeping for ${formatSleepDuration(openSleepSession.startedAt)}`
              : latestSleepSession
                ? `Last sleep: ${formatSleepDuration(
                    latestSleepSession.startedAt,
                    latestSleepSession.endedAt
                  )}`
                : "Track your next sleep session."}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3">
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant={openSleepSession ? "secondary" : "default"}
              onClick={store.startSleep}
              disabled={Boolean(openSleepSession)}
            >
              Go to sleep now
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={store.endSleep}
              disabled={!openSleepSession}
            >
              Just woke up
            </Button>
          </div>
          <div className="grid gap-2 rounded-lg border bg-background p-3">
            <label
              htmlFor="sleep-hours"
              className="text-sm font-medium text-foreground"
            >
              Manual sleep duration
            </label>
            <div className="flex items-center gap-2">
              <Input
                id="sleep-hours"
                inputMode="decimal"
                placeholder="7.5"
                value={totalSleepHours ? totalSleepHours.toFixed(1) : ""}
                onChange={(event) =>
                  store.setSleepDuration(Number(event.target.value) || 0)
                }
              />
              <span className="text-sm text-muted-foreground">hours</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UtensilsIcon className="size-4" />
            Nutrition
          </CardTitle>
          <CardDescription>
            Daily target: {store.data.targets.calories} kcal and{" "}
            {store.data.targets.protein}g protein.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid grid-cols-2 gap-3">
            <MetricInput
              icon={<FlameIcon className="size-4" />}
              label="Calories"
              value={store.selectedDay.nutrition.calories}
              target={store.data.targets.calories}
              percent={caloriesPercent}
              onChange={(value) => handleNutritionChange("calories", value)}
            />
            <MetricInput
              icon={<BrainIcon className="size-4" />}
              label="Protein"
              suffix="g"
              value={store.selectedDay.nutrition.protein}
              target={store.data.targets.protein}
              percent={proteinPercent}
              onChange={(value) => handleNutritionChange("protein", value)}
            />
          </div>

          <form onSubmit={handleAnalyzeMeal} className="grid gap-3">
            <Textarea
              name="description"
              placeholder="Describe a meal, e.g. chicken rice bowl with avocado"
              value={mealDescription}
              onChange={(event) => setMealDescription(event.target.value)}
            />
            <Input
              name="image"
              type="file"
              accept="image/*"
              onChange={(event) =>
                setMealImage(event.target.files?.item(0) ?? null)
              }
            />
            <Button type="submit" disabled={isAnalyzing}>
              {isAnalyzing ? "Analyzing..." : "Analyze meal with AI"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

function MetricInput({
  icon,
  label,
  value,
  target,
  percent,
  suffix,
  onChange,
}: {
  icon: React.ReactNode
  label: string
  value: number
  target: number
  percent: number
  suffix?: string
  onChange: (value: string) => void
}) {
  return (
    <div className="grid gap-2 rounded-lg border bg-background p-3">
      <div className="flex items-center gap-2 text-sm font-medium">
        {icon}
        {label}
      </div>
      <Input
        inputMode="numeric"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label={label}
      />
      <div className="space-y-1">
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>
            {value}
            {suffix}
          </span>
          <span>
            {target}
            {suffix}
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>
    </div>
  )
}
