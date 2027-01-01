import React from "react";
import { Button as UiButton } from "./ui/button";
import { cn } from "@/utils/uiUtils";

export interface CustomButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  label: React.ReactNode;
}

export function Button({
  className = "",
  label,
  type = "button",
  ...props
}: CustomButtonProps) {
  return (
    <UiButton
      type={type}
      className={cn(
        "bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed font-bold py-2 px-4 h-auto rounded text-white",
        className,
      )}
      {...props}
    >
      {label}
    </UiButton>
  );
}
