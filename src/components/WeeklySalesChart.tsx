import { useState } from 'react';

interface WeeklySalesChartProps {
  todayStoreMillions: number;
  todayKitchenMillions: number;
}

interface DayPoint {
  label: string;
  store: number;
  kitchen: number;
}

export function WeeklySalesChart({
  todayStoreMillions,
  todayKitchenMillions,
}: WeeklySalesChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const data: DayPoint[] = [
    { label: 'Dushanba', store: 0, kitchen: 0 },
    { label: 'Seshanba', store: 0, kitchen: 0 },
    { label: 'Chorshanba', store: 0, kitchen: 0 },
    { label: 'Payshanba', store: 0, kitchen: 0 },
    { label: 'Juma', store: 0, kitchen: 0 },
    { label: 'Shanba', store: 0, kitchen: 0 },
    { label: 'Bugun', store: todayStoreMillions, kitchen: todayKitchenMillions },
  ];

  const maxVal = Math.max(
    1,
    ...data.map((d) => Math.max(d.store, d.kitchen) * 1.15)
  );

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => +(maxVal * t).toFixed(2));

  return (
    <div className="w-full">
      <div className="flex items-center gap-5 mb-4 text-xs font-semibold text-slate-600 dark:text-slate-300">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-sm bg-emerald-500 inline-block" />
          <span>Magazin (POS)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-sm bg-rose-500 inline-block" />
          <span>Oshxona (KDS)</span>
        </div>
      </div>

      <div className="relative h-64 w-full select-none">
        <div className="absolute inset-0 flex flex-col justify-between pb-7 pointer-events-none">
          {[...yTicks].reverse().map((tick, idx) => (
            <div key={idx} className="flex items-center gap-2 w-full">
              <span className="w-10 text-right text-[11px] font-mono tabular-nums text-slate-400">
                {tick}m
              </span>
              <div className="flex-1 border-b border-slate-200/70 dark:border-slate-800" />
            </div>
          ))}
        </div>

        <div className="relative h-full pl-12 pr-2 pb-7 flex items-end justify-between gap-2 sm:gap-4">
          {data.map((point, idx) => {
            const storeH = point.store > 0 ? Math.max(6, (point.store / maxVal) * 100) : 2;
            const kitchenH = point.kitchen > 0 ? Math.max(6, (point.kitchen / maxVal) * 100) : 2;
            const isHovered = hoveredIndex === idx;

            return (
              <div
                key={point.label}
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
                className="relative flex-1 h-full flex flex-col justify-end items-center group"
              >
                {isHovered && (
                  <div className="absolute -top-2 z-10 px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-[11px] font-mono tabular-nums shadow-lg whitespace-nowrap pointer-events-none">
                    {point.label}: POS {point.store.toFixed(2)}m · KDS {point.kitchen.toFixed(2)}m
                  </div>
                )}

                <div className="w-full h-full flex items-end justify-center gap-1 sm:gap-1.5 pt-4">
                  <div
                    style={{ height: `${storeH}%` }}
                    className={`w-3 sm:w-5 rounded-t-md transition-all duration-200 ${
                      point.store > 0
                        ? 'bg-emerald-500 group-hover:bg-emerald-400'
                        : 'bg-slate-200 dark:bg-slate-800'
                    }`}
                  />
                  <div
                    style={{ height: `${kitchenH}%` }}
                    className={`w-3 sm:w-5 rounded-t-md transition-all duration-200 ${
                      point.kitchen > 0
                        ? 'bg-rose-500 group-hover:bg-rose-400'
                        : 'bg-slate-200 dark:bg-slate-800'
                    }`}
                  />
                </div>

                <span className="absolute -bottom-6 text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate max-w-full">
                  {point.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
