import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-base font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 [&>svg.mr-2]:mr-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline:
          "border border-input bg-background hover:bg-accent hover:text-accent-foreground",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-11 rounded-lg px-4 py-2",
        sm: "h-10 rounded-lg px-3 py-1.5 text-sm md:h-9",
        lg: "h-12 rounded-lg px-8",
        icon: "h-11 w-11 shrink-0 rounded-lg",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

// En móvil, los botones con texto largo y sin alto fijo crecen cuando el texto ocupa varias líneas.
const wrapOnMobile = {
  default: "max-sm:h-auto max-sm:min-h-11",
  sm: "max-sm:h-auto max-sm:min-h-10",
  lg: "max-sm:h-auto max-sm:min-h-12",
}

const hasFixedHeight = (className?: string) =>
  /(^|\s)(h-|size-)/.test(className ?? "")

const textLength = (node: React.ReactNode): number =>
  React.Children.toArray(node).reduce<number>((total, child) => {
    if (typeof child === "string" || typeof child === "number") return total + String(child).length
    return React.isValidElement<{ children?: React.ReactNode }>(child) ? total + textLength(child.props.children) : total
  }, 0)

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(
          buttonVariants({ variant, size }),
          size !== "icon" &&
            !hasFixedHeight(className) &&
            textLength(props.children) > 18 && [
              "max-w-full max-sm:whitespace-normal max-sm:leading-tight",
              wrapOnMobile[size ?? "default"],
            ],
          className
        )}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
