import { type ElementType, type ReactNode } from "react";

interface ContainerProps {
  as?: ElementType;
  children: ReactNode;
  className?: string;
}

export default function Container({
  as: Tag = "div",
  children,
  className = "",
}: ContainerProps) {
  return (
    <Tag className={`mx-auto px-4 md:max-w-[96vw] md:px-8 ${className}`}>
      {children}
    </Tag>
  );
}
