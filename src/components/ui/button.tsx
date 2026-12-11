import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const variants = cva("btn", {
  variants: { variant: { default: "btn-primary", outline: "btn-outline", ghost: "btn-ghost" }, size: { default: "", icon: "btn-icon" } },
  defaultVariants: { variant: "default", size: "default" }
});

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof variants> & { asChild?: boolean };

export const Button = React.forwardRef<HTMLButtonElement, Props>(function Button(
  { className, variant, size, asChild, ...props }, ref
) {
  const Element = asChild ? Slot : "button";
  return <Element ref={ref} className={cn(variants({ variant, size }), className)} {...props} />;
});
