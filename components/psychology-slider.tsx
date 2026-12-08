"use client"

import { Slider } from "@/components/ui/slider"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import { describeSlider } from "@/lib/prompts/helpers"

interface PsychologySliderProps {
  label: string
  leftLabel: string
  rightLabel: string
  value: number
  onChange: (value: number) => void
}

export function PsychologySlider({ label, leftLabel, rightLabel, value, onChange }: PsychologySliderProps) {
  const pos = Math.max(1, Math.min(5, Math.round(value)))
  const currentLabel = describeSlider(pos, leftLabel, rightLabel) || "Équilibré"

  return (
    <div className="space-y-3">
      <Label className="text-sm font-medium">{label}</Label>
      <div className="space-y-2">
        <Slider
          value={[pos]}
          onValueChange={([v]) => onChange(v)}
          min={1}
          max={5}
          step={1}
          aria-label={label}
          aria-valuetext={currentLabel}
        />
        <div className="flex justify-between text-xs text-muted-foreground">
          <span className={cn(pos === 1 && "font-semibold text-foreground")}>{leftLabel}</span>
          <span className={cn(pos === 3 && "font-semibold text-foreground")}>Équilibré</span>
          <span className={cn(pos === 5 && "font-semibold text-foreground")}>{rightLabel}</span>
        </div>
        {pos !== 3 && <p className="text-center text-xs font-medium first-letter:uppercase">{currentLabel}</p>}
      </div>
    </div>
  )
}
