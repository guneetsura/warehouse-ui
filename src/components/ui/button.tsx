import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { Slot } from "radix-ui"

/*
 * HMI controls: carbon command surfaces, 10 px inner radius, hairline
 * borders, orange focus signal. Height is a minimum so long labels never clip.
 * API preserved: variants/sizes/asChild unchanged.
 */
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-md border text-[11px] leading-none font-semibold tracking-[0.08em] whitespace-nowrap uppercase transition-[background-color,border-color,color,box-shadow,transform,opacity] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] outline-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:not-aria-[haspopup]:scale-[0.985] motion-reduce:active:scale-100 disabled:pointer-events-none disabled:opacity-45 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "border-[#222730] bg-[#222730] text-white hover:border-[#2E3542] hover:bg-[#2E3542] dark:border-[#333A46] dark:bg-[#252B36] dark:text-[#F8FAFC] dark:hover:bg-[#2E3542]",
        outline:
          "border-border bg-card text-foreground hover:border-border-strong hover:bg-background-raised",
        secondary:
          "border-transparent bg-secondary text-secondary-foreground hover:brightness-95",
        ghost:
          "border-transparent text-muted-strong hover:bg-secondary hover:text-foreground aria-expanded:bg-secondary",
        destructive:
          "border-destructive bg-destructive text-destructive-foreground hover:brightness-95",
        // Tinted outline actions: state is carried by icon and label, not a fill.
        success:
          "border-free-border/50 bg-card text-free-ink hover:border-free-border hover:bg-free-surface dark:border-free-border/40 dark:bg-transparent dark:hover:bg-free-surface",
        danger:
          "border-occupied-border/50 bg-card text-occupied-ink hover:border-occupied-border hover:bg-occupied-surface dark:border-occupied-border/40 dark:bg-transparent dark:hover:bg-occupied-surface",
        link: "border-transparent bg-transparent text-primary underline decoration-primary/40 underline-offset-4 hover:decoration-primary",
        login:
          "border border-transparent bg-[#2B323E] text-white hover:bg-[#363F4E] focus-visible:outline-[#FF5500] dark:border-white/10 dark:bg-[#252B36] dark:text-[#F8FAFC] dark:hover:bg-[#2F3746] dark:focus-visible:outline-[#FF5500]",
      },
      size: {
        // 44 px targets on touch, the denser desktop scale from sm upward.
        default: "min-h-11 gap-1.5 px-3.5 sm:min-h-9",
        xs: "min-h-11 gap-1 px-2 sm:min-h-7",
        sm: "min-h-11 gap-1.5 px-2.5 sm:min-h-8",
        lg: "min-h-11 gap-2 px-5",
        icon: "size-11 sm:size-9",
        "icon-xs": "size-11 sm:size-7",
        "icon-sm": "size-11 sm:size-8",
        "icon-lg": "size-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(
        buttonVariants({ variant, size }),
        variant === "link" && "min-h-0 px-0 py-0",
        className,
      )}
      {...props}
    />
  )
}

export { Button }
