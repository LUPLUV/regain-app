"use client"

import * as React from "react"
import { ActivityIcon, CalendarDaysIcon } from "lucide-react"

import { ProgressMatrix } from "@/components/dashboard/progress-matrix"
import { TodayView } from "@/components/dashboard/today-view"
import { Button } from "@/components/ui/button"
import { useDashboardStorage } from "@/hooks/use-dashboard-storage"
import { cn } from "@/lib/utils"

type View = "today" | "matrix"

export function DashboardApp() {
  const store = useDashboardStorage()
  const [view, setView] = React.useState<View>("today")

  if (!store.isLoaded) {
    return (
      <main className="mx-auto flex min-h-svh w-full max-w-3xl items-center justify-center p-4">
        <div className="text-sm text-muted-foreground">
          Loading dashboard...
        </div>
      </main>
    )
  }

  return (
    <main className="mx-auto min-h-svh w-full max-w-3xl px-4 py-5 sm:px-6">
      <header className="mb-5 grid gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Regain dashboard</p>
          <h1 className="text-2xl font-semibold tracking-tight">
            Bodybuilding routine
          </h1>
        </div>
        <div className="grid grid-cols-2 gap-2 rounded-lg bg-muted p-1">
          <ViewButton
            isActive={view === "today"}
            onClick={() => setView("today")}
            icon={<ActivityIcon />}
          >
            Day
          </ViewButton>
          <ViewButton
            isActive={view === "matrix"}
            onClick={() => setView("matrix")}
            icon={<CalendarDaysIcon />}
          >
            Matrix
          </ViewButton>
        </div>
      </header>

      {view === "today" ? (
        <TodayView store={store} />
      ) : (
        <ProgressMatrix store={store} />
      )}
    </main>
  )
}

function ViewButton({
  isActive,
  icon,
  children,
  onClick,
}: {
  isActive: boolean
  icon: React.ReactNode
  children: React.ReactNode
  onClick: () => void
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      className={cn(
        "gap-2",
        isActive && "bg-background shadow-xs hover:bg-background"
      )}
      onClick={onClick}
    >
      <span className="[&_svg]:size-4">{icon}</span>
      {children}
    </Button>
  )
}
