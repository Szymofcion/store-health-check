import type { ReactNode } from "react";

interface ContainerProps {
  children: ReactNode;
  className?: string;
}

// Shared page container — centered, 20px gutters, max-width stepping up with
// each breakpoint (640 / 720 / 1024 / 1280 / 1536).
export const Container = ({ children, className = "" }: ContainerProps) => {
  return <div className={`container ${className}`}>{children}</div>;
};
