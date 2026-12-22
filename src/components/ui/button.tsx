"use client";

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  // A label may wrap onto a second line (the heights are minimums): a long Tamil or Malayalam label on a 360px
  // screen otherwise stays on one line and pushes the whole page wider than the screen. Icons never shrink.
  "inline-flex items-center justify-center whitespace-normal text-center rounded-2xl text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        // A gradient across three of the app's colours. The light shades are dark enough for white text
        // (each stop is at least 5.4:1) and the dark-theme shades light enough for dark text.
        default:
          "bg-primary bg-gradient-to-r from-emerald-700 via-teal-700 to-sky-700 text-white shadow-md shadow-teal-700/20 transition-[filter,box-shadow] hover:shadow-lg hover:brightness-110 dark:from-emerald-400 dark:via-sky-400 dark:to-violet-400 dark:text-slate-950 dark:shadow-sky-400/20",
        destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline: "border border-input bg-transparent hover:bg-accent hover:text-accent-foreground",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline"
      },
      size: {
        default: "min-h-11 px-4 py-2",
        sm: "min-h-9 rounded-xl px-3 py-1.5",
        lg: "min-h-12 rounded-2xl px-8 py-2",
        icon: "h-10 w-10"
      }
    },
    defaultVariants: {
      variant: "default",
      size: "default"
    }
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
