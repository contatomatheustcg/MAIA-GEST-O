import { formatCurrency } from "@/lib/dates";
import { Gauge } from "lucide-react";

function countBusinessDays(start: Date, end: Date) {
  let count = 0;
  const cur = new Date(start);
  cur.setHours(0, 0, 0, 0);
  const endClean = new Date(end);
  endClean.setHours(0, 0, 0, 0);
  while (cur <= endClean) {
    const dow = cur.getDay();
    if (dow !== 0 && dow !== 6) count++;
    cur.setDate(cur.getDate() + 1);
  }
  return count;
}

const ZONES = [
  { max: 80, label: "Baixo", color: "#f43f5e", soft: "#fecdd3" },
  { max: 100, label: "Normal", color: "#d97706", soft: "#fde68a" },
  { max: 120, label: "Bom", color: "#059669", soft: "#a7f3d0" },
  { max: Infinity, label: "Ótimo", color: "#0284c7", soft: "#bae6fd" },
];

function zoneOf(pacing: number) {
  return ZONES.find(zone => pacing < zone.max) ?? ZONES[ZONES.length - 1];
}

function needleAngle(pacing: number) {
  if (pacing < 80) return -90 + (pacing / 80) * 45;
  if (pacing < 100) return -45 + ((pacing - 80) / 20) * 45;
  if (pacing < 120) return (pacing - 100) / 20 * 45;
  return 45 + ((Math.min(pacing, 150) - 120) / 30) * 45;
}

export function RitmoGauge({ meta, faturado }: { meta: number; faturado: number }) {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const totalBusinessDays = Math.max(1, countBusinessDays(monthStart, monthEnd));
  const limit = now <= monthEnd ? now : monthEnd;
  const businessDaysPassed = limit >= monthStart ? countBusinessDays(monthStart, limit) : 0;

  const expectedPercentage = businessDaysPassed / totalBusinessDays;
  const expectedVolume = meta * expectedPercentage;
  const pacing = expectedVolume > 0 ? (faturado / expectedVolume) * 100 : 0;

  const zone = zoneOf(pacing);
  const activeIndex = ZONES.indexOf(zone);
  const angle = needleAngle(pacing);
  const r = 80;
  const circ = Math.PI * r;
  const q = circ / 4;

  return (
    <div className="glass-card flex h-full flex-col justify-between rounded-[1.5rem] p-6">
      <div className="flex items-center gap-2.5">
        <div className="rounded-xl bg-cyan-50 p-2.5 text-primary"><Gauge className="h-5 w-5" /></div>
        <div>
          <p className="text-[10px] font-black uppercase tracking-[.2em] text-muted-foreground">Termômetro de ritmo</p>
          <p className="text-sm font-bold">Ritmo do mês</p>
        </div>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center pt-4">
        <svg viewBox="0 0 200 120" className="w-full max-w-[240px] overflow-visible">
          {ZONES.map((z, i) => (
            <path
              key={z.label}
              d="M 20 100 A 80 80 0 0 1 180 100"
              fill="none"
              stroke={z.color}
              strokeWidth={16}
              strokeLinecap="round"
              strokeDasharray={`${q - 2} ${circ}`}
              strokeDashoffset={-q * i}
              className="transition-opacity duration-500"
              opacity={i === activeIndex ? 1 : 0.15}
            />
          ))}
          <line
            x1="100" y1="100" x2="100" y2="35"
            stroke="#334155" strokeWidth={4} strokeLinecap="round"
            style={{ transformOrigin: "100px 100px", transform: `rotate(${angle}deg)`, transition: "transform 1s ease-out" }}
          />
          <circle cx="100" cy="100" r="8" fill="#fff" stroke="#334155" strokeWidth={3} />
        </svg>

        <p className="mt-2 text-3xl font-black uppercase tracking-tight" style={{ color: zone.color }}>{zone.label}</p>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-4 border-t border-border/70 pt-4">
        <div>
          <p className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">Deveríamos ter vendido</p>
          <p className="mt-1 font-mono text-sm font-bold">{formatCurrency(expectedVolume)}</p>
        </div>
        <div className="text-right">
          <p className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">Dias úteis</p>
          <p className="mt-1 font-mono text-sm font-bold"><span>{businessDaysPassed}</span><span className="text-muted-foreground"> / {totalBusinessDays}</span></p>
        </div>
      </div>
    </div>
  );
}
