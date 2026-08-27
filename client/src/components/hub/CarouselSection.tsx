import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@iconify/react";

interface CarouselSectionProps {
  title: string;
  children: ReactNode;
}

export function CarouselSection({ title, children }: CarouselSectionProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;

    const update = () => {
      setCanLeft(el.scrollLeft > 4);
      setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    el.addEventListener("scroll", update, { passive: true });
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, [children]);

  const scrollByCard = (dir: 1 | -1) => {
    trackRef.current?.scrollBy({ left: dir * 260, behavior: "smooth" });
  };

  return (
    <section>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xs font-bold uppercase tracking-[1.5px] text-[var(--hub-muted-foreground)]">{title}</h2>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => scrollByCard(-1)}
            disabled={!canLeft}
            aria-label="Anterior"
            className="hub-btn-icon h-8 w-8 disabled:opacity-30"
          >
            <Icon icon="mdi:chevron-left" className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollByCard(1)}
            disabled={!canRight}
            aria-label="Próximo"
            className="hub-btn-icon h-8 w-8 disabled:opacity-30"
          >
            <Icon icon="mdi:chevron-right" className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div ref={trackRef} className="hub-no-scrollbar flex gap-4 overflow-x-auto scroll-smooth pb-1">
        {children}
      </div>
    </section>
  );
}
