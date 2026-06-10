"use client"

import { CheckIcon, MinusIcon, XIcon } from "lucide-react"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { useDashboardStorage } from "@/hooks/use-dashboard-storage"
import { cn } from "@/lib/utils"

type ProgressMatrixProps = {
  store: ReturnType<typeof useDashboardStorage>
}

export function ProgressMatrix({ store }: ProgressMatrixProps) {
  const days = store.getLastSevenDays()

  return (
    <Card>
      <CardHeader>
        <CardTitle>Progress Matrix</CardTitle>
        <CardDescription>
          Last 7 days across nutrition targets and habits.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="sticky left-0 z-10 min-w-32 bg-card">
                Metric / Habit
              </TableHead>
              {days.map((day) => (
                <TableHead
                  key={day.key}
                  className={cn("text-center", day.isToday && "text-primary")}
                >
                  <div>{day.label}</div>
                  <div className="text-xs font-normal text-muted-foreground">
                    {day.key.slice(5)}
                  </div>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell className="sticky left-0 z-10 bg-card font-medium">
                Calories
              </TableCell>
              {days.map((day) => (
                <TableCell key={day.key} className="text-center tabular-nums">
                  {day.entry.nutrition.calories || (
                    <MinusIcon className="mx-auto size-4 text-muted-foreground" />
                  )}
                </TableCell>
              ))}
            </TableRow>
            <TableRow>
              <TableCell className="sticky left-0 z-10 bg-card font-medium">
                Protein
              </TableCell>
              {days.map((day) => (
                <TableCell key={day.key} className="text-center tabular-nums">
                  {day.entry.nutrition.protein ? (
                    `${day.entry.nutrition.protein}g`
                  ) : (
                    <MinusIcon className="mx-auto size-4 text-muted-foreground" />
                  )}
                </TableCell>
              ))}
            </TableRow>
            {store.data.habits.map((habit) => (
              <TableRow key={habit.id}>
                <TableCell className="sticky left-0 z-10 bg-card font-medium">
                  {store.formatHabitLabel(habit)}
                </TableCell>
                {days.map((day) => {
                  const isDone = day.entry.completedHabitIds.includes(habit.id)

                  return (
                    <TableCell key={day.key} className="text-center">
                      {isDone ? (
                        <CheckIcon className="mx-auto size-4 text-emerald-500" />
                      ) : (
                        <XIcon className="mx-auto size-4 text-muted-foreground" />
                      )}
                    </TableCell>
                  )
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
