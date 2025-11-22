import React from "react";
import { cn } from "@/lib/utils";

type ProgressProps = {
  value: number;
  className?: string;
};

export const Progress: React.FC<ProgressProps> = ({ value, className }) => {
  return (
    <div className={cn("h-2 w-full overflow-hidden rounded-full bg-gray-200", className)}>
      <div className="h-full bg-[#2563eb] transition-all" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
};
