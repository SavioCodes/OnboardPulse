import React from "react";
import { cn } from "@/lib/utils";

type BadgeProps = React.HTMLAttributes<HTMLSpanElement> & {
  variant?: "default" | "success" | "warning" | "outline";
};

export const Badge: React.FC<BadgeProps> = ({ className, children, variant = "default", ...props }) => {
  const variants = {
    default: "bg-[#2563eb]/10 text-[#2563eb]",
    success: "bg-green-100 text-green-700",
    warning: "bg-[#f97316]/10 text-[#c2410c]",
    outline: "border border-gray-300 text-gray-700",
  };
  return (
    <span
      className={cn("inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold", variants[variant], className)}
      {...props}
    >
      {children}
    </span>
  );
};
