import * as React from "react"

import { cn } from "@/lib/utils"

// `block` deja el icono nativo en el borde derecho; con `flex` queda pegado al texto.
const PICKER_BASE =
  "block sm:max-w-xs sm:[[role=dialog]_&]:max-w-none rounded-lg dark:[color-scheme:dark] [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-date-and-time-value]:text-left"

// Se aplica después de `className` para que ninguna pantalla recorte el valor ni el icono.
const PICKER_MIN_WIDTH: Record<string, string> = {
  date: "min-w-[11rem]",
  time: "min-w-[8.5rem]",
  "datetime-local": "min-w-[15rem]",
  month: "min-w-[12rem]",
  week: "min-w-[12rem]",
}

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    const pickerMinWidth = type ? PICKER_MIN_WIDTH[type] : undefined
    return (
      <input
        type={type}
        className={cn(
          "flex h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-base file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
          pickerMinWidth && PICKER_BASE,
          pickerMinWidth ? className?.replace(/(^|\s)rounded-full(?=\s|$)/g, " ") : className,
          pickerMinWidth && ["pl-3 pr-3", pickerMinWidth]
        )}
        ref={ref}
        {...props}
      />
    )
  }
)
Input.displayName = "Input"

export { Input }
