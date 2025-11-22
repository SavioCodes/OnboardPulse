import React from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "outline" | "danger";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: "sm" | "md" | "lg";
};

export const Button: React.FC<ButtonProps> = ({
  className,
  children,
  variant = "primary",
  size = "md",
  ...props
}) => {
  const base =
    "inline-flex items-center justify-center rounded-lg font-medium transition-colors disabled:opacity-60 disabled:cursor-not-allowed";
  const variants: Record<Variant, string> = {
    primary: "bg-[#2563eb] text-white hover:bg-[#1d4ed8]",
    secondary: "bg-[#0ea5e9] text-white hover:bg-[#0284c7]",
    ghost: "bg-transparent hover:bg-black/5",
    outline: "border border-gray-200 hover:bg-black/5",
    danger: "bg-[#f97316] text-white hover:bg-[#ea580c]",
  };

  const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
    sm: "text-sm px-3 py-2",
    md: "text-sm px-4 py-2.5",
    lg: "text-base px-5 py-3",
  };

  return (
    <button className={cn(base, variants[variant], sizes[size], className)} {...props}>
      {children}
    </button>
  );
};
