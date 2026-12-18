import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import { Loader2 } from "lucide-react"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  // Accent budget (DESIGN.md §10): only `default` carries teal. Outline /
  // secondary / ghost hover on neutral surface steps, never on the accent tint.
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full text-[13px] font-medium ring-offset-background transition-[color,background-color,border-color,box-shadow,transform] duration-150 motion-safe:active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary font-semibold text-primary-foreground shadow-[0_1px_2px_hsl(var(--primary)/.3)] hover:brightness-[1.08] active:brightness-[0.94]",
        destructive:
          "bg-destructive font-semibold text-destructive-foreground hover:brightness-[1.08] active:brightness-[0.94]",
        outline:
          "border border-hairline bg-card text-ink-2 hover:bg-surface-2 hover:text-ink",
        secondary:
          "bg-surface-2 text-ink hover:bg-surface-3",
        // Material 3 "filled tonal": the strongest control inside a section
        // that is not THE page primary (accent tint, dark-teal text).
        // Hover/press via brightness like the filled variants (element-specs
        // §8) — an `/80` alpha would let the page background bleed through
        // and change the tint per surface.
        tonal: "bg-accent text-accent-foreground hover:brightness-[1.04] active:brightness-[0.96]",
        ghost: "text-ink-2 hover:bg-surface-3 hover:text-ink",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        // « Poste de travail » sizes (owner 2026-12-18): 32 px pills, 13 px
        // text, 32 px square icon buttons — above WCAG 2.5.8's 24 px.
        default: "h-8 px-3.5",
        sm: "h-7 px-3 text-[12.5px]",
        lg: "h-10 px-6 text-sm",
        icon: "h-8 w-8 rounded-[7px]",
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
  loading?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, loading = false, disabled, children, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    if (asChild) {
      return (
        <Comp
          className={cn(buttonVariants({ variant, size, className }))}
          ref={ref}
          {...props}
        >
          {children}
        </Comp>
      )
    }
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        {...props}
      >
        {loading ? <Loader2 className="animate-spin" /> : null}
        {children}
      </Comp>
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
