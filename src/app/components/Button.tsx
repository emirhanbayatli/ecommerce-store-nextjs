import React from "react";

export interface CustomButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  label: React.ReactNode;
}

export function Button({
  className = "",
  onClick,
  label,
  type = "button",
  disabled,
  ...props
}: CustomButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={`bg-blue-500 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed font-bold py-2 px-4 rounded text-white ${className}`}
      onClick={onClick}
      {...props}
    >
      {label}
    </button>
  );
}
