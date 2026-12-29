export const fieldClass =
  "h-11 w-full min-w-0 rounded-control border border-input bg-background px-3 text-sm font-semibold text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20 disabled:opacity-60"

export const labelClass = "text-sm font-semibold text-foreground"

export const smallLabelClass = "text-xs font-semibold text-muted-foreground"

export const textareaClass =
  "w-full min-w-0 resize-y rounded-control border border-input bg-background p-3 text-sm leading-relaxed outline-none transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20 disabled:opacity-60"

export const sectionClass = "min-w-0 rounded-xl border border-border bg-card"

export function invalidClass(base: string, invalid: boolean): string {
  return invalid ? `${base} border-destructive` : base
}
