import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export interface FactorChartDatum {
  shortLabel: string;
  symbolBase: string;
  symbolSub: string;
  value: number;
}

interface CustomFactorTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: FactorChartDatum }>;
}

function CustomFactorTooltip({ active, payload }: CustomFactorTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  return (
    <div className="bg-white border border-[#D1D5DB] rounded px-3 py-2 text-xs text-[#0F172A]">
      <div className="font-semibold text-[#0F172A] flex items-center gap-1.5">
        <span>{item.shortLabel}</span>
        <span className="font-mono text-slate-500">
          ({item.symbolBase}
          {item.symbolSub ? <sub>{item.symbolSub}</sub> : null})
        </span>
      </div>
      <div className="font-mono font-semibold text-[#0F172A] mt-0.5 tabular-nums">
        {Number(item.value).toFixed(4)}×
      </div>
    </div>
  );
}

export function FactorContributionChart({
  title,
  subtitle,
  data,
}: {
  title: string;
  subtitle: string;
  data: FactorChartDatum[];
}) {
  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-[#0F172A]">{title}</h3>
        <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
      </div>
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 12, right: 16, left: 4, bottom: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#D1D5DB" vertical={false} />
            <XAxis
              dataKey="shortLabel"
              tick={{ fontSize: 11, fill: '#475569' }}
              interval={0}
              angle={data.length > 7 ? -20 : 0}
              textAnchor={data.length > 7 ? 'end' : 'middle'}
              height={data.length > 7 ? 42 : 28}
            />
            <YAxis tick={{ fontSize: 11, fill: '#64748B' }} width={40} />
            <Tooltip content={<CustomFactorTooltip />} cursor={{ fill: '#F0F2F5' }} />
            <ReferenceLine y={1} stroke="#64748B" strokeDasharray="4 4" />
            <Bar dataKey="value" radius={[4, 4, 0, 0]} isAnimationActive={false}>
              {data.map((entry) => (
                <Cell
                  key={`${entry.shortLabel}-${entry.symbolSub}`}
                  fill={
                    entry.value > 2.0
                      ? '#B91C1C'
                      : entry.value > 1.0
                      ? '#B45309'
                      : '#1D4ED8'
                  }
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
