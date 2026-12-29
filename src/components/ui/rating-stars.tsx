"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

type RatingStarsProps = {
  value: number;
  onChange?: (value: number) => void;
  readOnly?: boolean;
  disabled?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
};

const sizeClass = {
  sm: "h-4 w-4",
  md: "h-5 w-5",
  lg: "h-8 w-8",
};

export function RatingStars({
  value,
  onChange,
  readOnly = false,
  disabled = false,
  size = "md",
  className,
}: RatingStarsProps) {
  const [hover, setHover] = useState(0);
  const interactive = !readOnly && Boolean(onChange) && !disabled;
  const shown = hover || value;

  return (
    <div
      className={cn("flex items-center gap-1", className)}
      role={interactive ? "radiogroup" : "img"}
      aria-label={`${value} de 5`}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = shown >= star;
        const starClass = cn(
          sizeClass[size],
          "transition-colors",
          filled ? "fill-primary text-primary" : "text-muted-foreground",
          interactive && "cursor-pointer",
          disabled && "pointer-events-none opacity-50",
        );

        if (!interactive) {
          return <Star key={star} className={starClass} aria-hidden />;
        }

        return (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={value === star}
            aria-label={`${star} ${star === 1 ? "estrella" : "estrellas"}`}
            className="rounded-sm p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => onChange?.(star)}
            onMouseEnter={() => setHover(star)}
            onMouseLeave={() => setHover(0)}
          >
            <Star className={starClass} />
          </button>
        );
      })}
    </div>
  );
}
