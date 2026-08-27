import { Icon } from "@iconify/react";
import { motion } from "framer-motion";
import { useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { StatusBadge } from "@/components/design-system/StatusBadge";

interface SystemCardProps {
  title: string;
  tag: string;
  description: string;
  icon: string;
  tint: string;
  metricLabel?: string;
  metricValue?: string;
  href: string;
  locked?: boolean;
  delay?: number;
  variant?: "featured" | "compact";
  onHoverStart?: () => void;
  onHoverEnd?: () => void;
  className?: string;
}

export function SystemCard({
  title,
  tag,
  description,
  icon,
  tint,
  metricLabel,
  metricValue,
  href,
  locked = false,
  delay = 0,
  variant = "compact",
  onHoverStart,
  onHoverEnd,
  className,
}: SystemCardProps) {
  const [, setLocation] = useLocation();
  const featured = variant === "featured";

  return (
    <motion.div
      role={locked ? undefined : "link"}
      tabIndex={locked ? undefined : 0}
      onClick={locked ? undefined : () => setLocation(href)}
      onKeyDown={locked ? undefined : event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setLocation(href); } }}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay, ease: [0.16, 1, 0.3, 1] }}
      whileHover={locked ? undefined : featured ? { y: -6, scale: 1.03 } : { y: -3 }}
      onMouseEnter={onHoverStart}
      onMouseLeave={onHoverEnd}
      className={cn(
        "hub-card group relative flex-shrink-0 overflow-hidden",
        featured
          ? "hub-card-hover-featured flex h-[320px] w-[220px] flex-col sm:w-[236px]"
          : "hub-card-hover flex h-[240px] w-[200px] flex-col justify-between gap-4 p-6 sm:w-[220px]",
        className
      )}
      style={{ opacity: locked ? 0.55 : 1, cursor: locked ? "not-allowed" : "pointer" }}
    >
      {featured ? (
        <>
          {/* espaçador: reserva a altura do banner no fluxo normal */}
          <div className="h-[136px] w-full flex-shrink-0" aria-hidden />

          {/* banner colorido (equivalente à "imagem" do exemplo): cresce e
              cobre o card inteiro quando o mouse passa por cima */}
          <div
            aria-hidden
            className="absolute inset-x-0 top-0 h-[136px] transition-all duration-500 ease-[cubic-bezier(0.175,0.885,0,1)] group-hover:h-full group-hover:opacity-90"
            style={{ background: `linear-gradient(165deg, ${tint}26, ${tint}0a)` }}
          />

          <div className="absolute inset-x-0 top-0 flex items-start justify-between p-5">
            <div className="hub-icon-tile h-12 w-12" style={{ color: tint, background: `${tint}1c`, borderColor: `${tint}30` }}>
              <Icon icon={icon} className="h-6 w-6" />
            </div>
            <span className="text-[9px] font-bold uppercase tracking-[1.5px] text-[var(--hub-muted-foreground)]">
              {tag}
            </span>
          </div>

          <div className="relative z-10 flex flex-1 flex-col justify-end gap-3 bg-[var(--hub-card)] p-5 pt-4 transition-colors duration-500 group-hover:bg-transparent">
            <div className="min-w-0">
              <h3 className="truncate text-xl font-bold tracking-tight text-[var(--hub-foreground)]">{title}</h3>
              <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[var(--hub-muted-foreground)]">{description}</p>
            </div>

            {metricLabel && metricValue && (
              <div className="flex items-center justify-between border-t border-[var(--hub-border)] pt-3">
                <div className="min-w-0">
                  <p className="text-[9px] font-bold uppercase tracking-wide text-[var(--hub-muted-foreground)]">{metricLabel}</p>
                  <p className="mt-0.5 truncate text-sm font-bold text-[var(--hub-foreground)]">{metricValue}</p>
                </div>
                <div
                  className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full transition-transform duration-300 group-hover:scale-110"
                  style={{ background: `${tint}18`, color: tint }}
                >
                  <Icon icon="mdi:arrow-top-right" className="h-3.5 w-3.5" />
                </div>
              </div>
            )}
          </div>
        </>
      ) : (
        <>
          <div className="flex items-start justify-between">
            <div className="hub-icon-tile h-10 w-10" style={{ color: tint, background: `${tint}18`, borderColor: `${tint}30` }}>
              <Icon icon={icon} className="h-5 w-5" />
            </div>
            {locked ? (
              <StatusBadge label="Em breve" tone="neutral" icon="mdi:lock-outline" />
            ) : (
              <span className="text-[9px] font-bold uppercase tracking-[1.5px] text-[var(--hub-muted-foreground)]">
                {tag}
              </span>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="truncate text-base font-bold tracking-tight text-[var(--hub-foreground)]">{title}</h3>
          </div>

          {metricLabel && metricValue && (
            <div className="flex items-center justify-between border-t border-[var(--hub-border)] pt-3">
              <div className="min-w-0">
                <p className="text-[9px] font-bold uppercase tracking-wide text-[var(--hub-muted-foreground)]">{metricLabel}</p>
                <p className="mt-0.5 truncate text-sm font-bold text-[var(--hub-foreground)]">{metricValue}</p>
              </div>
              <div
                className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full"
                style={{ background: locked ? "var(--hub-muted)" : `${tint}18`, color: locked ? "var(--hub-muted-foreground)" : tint }}
              >
                <Icon icon={locked ? "mdi:lock-outline" : "mdi:arrow-top-right"} className="h-3.5 w-3.5" />
              </div>
            </div>
          )}
        </>
      )}
    </motion.div>
  );
}
