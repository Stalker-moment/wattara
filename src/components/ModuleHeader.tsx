import type { ReactNode } from "react";
export default function ModuleHeader({
  moduleNumber,
  title,
  description,
  actions,
}: {
  moduleNumber: string;
  badgeText?: string;
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <div className="module-header">
      <div>
        <p className="eyebrow">
          Percobaan {moduleNumber} <span className="muted">/ Wattara</span>
        </p>
        <h1>{title}</h1>
        <p className="module-description">{description}</p>
      </div>
      {actions && <div>{actions}</div>}
    </div>
  );
}
