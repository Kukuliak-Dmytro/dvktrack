import * as React from "react"

import { cn } from "@/lib/utils"

interface InputProps extends React.ComponentProps<"input"> {
  variant?: "default" | "number"
}

function Input({
  className,
  type,
  variant = "default",
  min,
  step,
  inputMode,
  onKeyDown,
  ...props
}: InputProps) {
  const isNumber = variant === "number"
  const resolvedMin = isNumber ? (min ?? 0) : min

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (
      isNumber &&
      Number(resolvedMin) >= 0 &&
      (e.key === "-" || e.key === "e" || e.key === "E")
    ) {
      e.preventDefault()
    }
    onKeyDown?.(e)
  }

  return (
    <input
      type={isNumber ? (type ?? "number") : type}
      min={resolvedMin}
      step={isNumber ? (step ?? "any") : step}
      inputMode={isNumber ? (inputMode ?? "decimal") : inputMode}
      onKeyDown={handleKeyDown}
      data-slot="input"
      className={cn(
        "file:text-foreground placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground dark:bg-input/30 border-border h-9 w-full min-w-0 rounded-[12px] border bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
        "focus-visible:border-ring focus-visible:ring-ring/40 focus-visible:ring-[length:var(--focus-ring-width)]",
        "aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
        isNumber && "tabular-nums",
        className
      )}
      {...props}
    />
  )
}

export { Input }
