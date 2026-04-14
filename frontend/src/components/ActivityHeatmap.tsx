'use client';

import { useMemo, useState } from 'react';
import type { HeatmapData } from '@/lib/api';

interface Props {
  data: HeatmapData;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY_LABELS = ['', 'Mon', '', 'Wed', '', 'Fri', ''];  // only show Mon/Wed/Fri

function getColor(count: number): string {
  if (count === 0) return '#1c1c1c';
  if (count === 1) return '#1a4731';
  if (count <= 3) return '#166534';
  if (count <= 5) return '#16a34a';
  return '#4ade80';
}

interface DayCell {
  date: string;
  count: number;
  isFuture: boolean;
}

export default function ActivityHeatmap({ data }: Props) {
  const [tooltip, setTooltip] = useState<{ text: string; x: number; y: number } | null>(null);

  const { weeks, monthLabels } = useMemo(() => {
    const countMap: Record<string, number> = {};
    for (const entry of data.heatmap) {
      countMap[entry.date] = entry.count;
    }

    const now = new Date();
    // Start from 52 weeks ago, aligned to Sunday
    const startDate = new Date(now);
    startDate.setDate(startDate.getDate() - 52 * 7);
    startDate.setDate(startDate.getDate() - startDate.getDay()); // snap to Sunday

    const weeks: DayCell[][] = [];
    const monthLabelMap: { month: string; weekIdx: number }[] = [];
    let lastMonth = -1;
    let current = new Date(startDate);

    for (let w = 0; w < 53; w++) {
      const week: DayCell[] = [];
      for (let d = 0; d < 7; d++) {
        const dateStr = current.toISOString().split('T')[0];
        if (d === 0 && current.getMonth() !== lastMonth) {
          lastMonth = current.getMonth();
          monthLabelMap.push({ month: MONTHS[current.getMonth()], weekIdx: w });
        }
        week.push({
          date: dateStr,
          count: countMap[dateStr] ?? 0,
          isFuture: current > now,
        });
        current = new Date(current);
        current.setDate(current.getDate() + 1);
      }
      weeks.push(week);
    }

    return { weeks, monthLabels: monthLabelMap };
  }, [data.heatmap]);

  const { stats } = data;
  const CELL = 13;    // px — cell size
  const GAP = 2;      // px — gap between cells
  const COL = CELL + GAP;
  const LEFT_PAD = 28; // space for day labels

  const svgWidth = LEFT_PAD + weeks.length * COL;
  const svgHeight = 20 + 7 * COL; // 20px for month labels + 7 rows

  return (
    <div className="space-y-5">
      {/* Grid */}
      <div className="relative overflow-x-auto">
        <svg
          width={svgWidth}
          height={svgHeight}
          style={{ display: 'block', minWidth: svgWidth }}
        >
          {/* Month labels */}
          {monthLabels.map((ml, i) => (
            <text
              key={i}
              x={LEFT_PAD + ml.weekIdx * COL}
              y={12}
              fontSize={10}
              fill="#71717a"
              fontFamily="inherit"
            >
              {ml.month}
            </text>
          ))}

          {/* Day-of-week labels */}
          {DAY_LABELS.map((label, di) =>
            label ? (
              <text
                key={di}
                x={LEFT_PAD - 4}
                y={20 + di * COL + CELL / 2 + 3}
                fontSize={9}
                fill="#71717a"
                textAnchor="end"
                fontFamily="inherit"
              >
                {label}
              </text>
            ) : null
          )}

          {/* Cells */}
          {weeks.map((week, wi) =>
            week.map((day, di) => (
              <rect
                key={`${wi}-${di}`}
                x={LEFT_PAD + wi * COL}
                y={20 + di * COL}
                width={CELL}
                height={CELL}
                rx={2}
                ry={2}
                fill={day.isFuture ? '#111' : getColor(day.count)}
                style={{ cursor: 'pointer', transition: 'fill 0.15s' }}
                onMouseEnter={(e) => {
                  const rect = (e.target as SVGRectElement).getBoundingClientRect();
                  setTooltip({
                    text: day.count === 0
                      ? `No problems on ${day.date}`
                      : `${day.count} problem${day.count > 1 ? 's' : ''} on ${day.date}`,
                    x: rect.left + rect.width / 2,
                    y: rect.top - 8,
                  });
                }}
                onMouseLeave={() => setTooltip(null)}
              />
            ))
          )}
        </svg>

        {/* Tooltip */}
        {tooltip && (
          <div
            className="fixed z-50 px-2.5 py-1.5 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-white pointer-events-none shadow-xl"
            style={{
              left: tooltip.x,
              top: tooltip.y,
              transform: 'translate(-50%, -100%)',
            }}
          >
            {tooltip.text}
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="flex items-center justify-end gap-1.5 text-xs text-zinc-600">
        <span>Less</span>
        {[0, 1, 2, 4, 6].map((v) => (
          <div
            key={v}
            className="w-3 h-3 rounded-sm"
            style={{ backgroundColor: getColor(v) }}
          />
        ))}
        <span>More</span>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-1 border-t border-zinc-800/60">
        <StatCell
          value={stats.totalSolved}
          label="problems solved for all time"
        />
        <StatCell
          value={stats.lastYearSolved}
          label="problems solved for the last year"
        />
        <StatCell
          value={stats.lastMonthSolved}
          label="problems solved for the last month"
        />
        <StatCell
          value={`${stats.maxStreak} days`}
          label="in a row max."
        />
        <StatCell
          value={`${stats.lastYearStreak} days`}
          label="in a row for the last year"
        />
        <StatCell
          value={`${stats.lastMonthStreak} days`}
          label="in a row for the last month"
        />
      </div>
    </div>
  );
}

function StatCell({ value, label }: { value: string | number; label: string }) {
  return (
    <div>
      <p className="text-2xl font-bold text-white">{value}</p>
      <p className="text-xs text-zinc-500 leading-snug mt-0.5">{label}</p>
    </div>
  );
}
