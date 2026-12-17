import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "soft" | "glass" | "dark";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variant?: Variant;
  readonly size?: "md" | "sm";
}

const VARIANT: Record<Variant, string> = {
  primary: "btn-primary",
  soft: "btn-soft",
  glass: "btn-glass",
  dark: "btn-dark",
};

export function Button({ variant = "primary", size = "md", className = "", type = "button", ...rest }: ButtonProps) {
  return <button type={type} className={`btn ${VARIANT[variant]} ${size === "sm" ? "btn-sm" : ""} ${className}`} {...rest} />;
}

export interface SegmentOption<T extends string> {
  readonly id: T;
  readonly label: string;
}

interface SegmentedProps<T extends string> {
  readonly label: string;
  readonly options: readonly SegmentOption<T>[];
  readonly value: T;
  readonly onChange: (v: T) => void;
  readonly dataAttr: "period" | "funnel";
}

/** Сегментированный переключатель (кнопки с aria-pressed) */
export function Segmented<T extends string>({ label, options, value, onChange, dataAttr }: SegmentedProps<T>) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={o.id === value}
          onClick={() => onChange(o.id)}
          {...(dataAttr === "period" ? { "data-period": o.id } : { "data-funnel": o.id })}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

interface SectionProps {
  readonly id: string;
  readonly kicker: string;
  readonly title: string;
  readonly action?: ReactNode;
  readonly alt?: boolean;
  readonly dark?: boolean;
  readonly children: ReactNode;
}

export function Section({ id, kicker, title, action, alt = false, dark = false, children }: SectionProps) {
  const titleId = `${id}-title`;
  return (
    <section
      id={id}
      aria-labelledby={titleId}
      className={`py-14 sm:py-20 ${alt ? "bg-[#e3e6ec]" : ""} ${dark ? "bg-night text-night-text" : ""}`}
    >
      <div className="container-page">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className={`kicker mb-2.5 ${dark ? "!text-accent-bright" : ""}`}>{kicker}</p>
            <h2 id={titleId} className="text-h2 max-w-[24ch]">
              {title}
            </h2>
          </div>
          {action}
        </div>
        {children}
      </div>
    </section>
  );
}

interface CardProps {
  readonly className?: string;
  readonly children: ReactNode;
  readonly as?: "div" | "article";
}

export function Card({ className = "", children }: CardProps) {
  return <div className={`neu p-5 sm:p-6 ${className}`}>{children}</div>;
}

export function CardTitle({ children, className = "" }: { readonly children: ReactNode; readonly className?: string }) {
  return <h3 className={`text-[18px] font-semibold tracking-[-0.01em] ${className}`}>{children}</h3>;
}
