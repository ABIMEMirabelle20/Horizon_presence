import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from 'recharts';
import { cssVar } from '../../config/theme';

const tick = { fill: 'var(--text-muted)', fontSize: 12 };

function ChartTooltip({ active, payload, label, unit = '' }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: '10px 14px', boxShadow: 'var(--shadow-md)', fontSize: 13 }}>
      <div style={{ fontWeight: 700, marginBottom: 4 }}>{label}</div>
      {payload.map((p) => (
        <div key={p.dataKey || p.name} style={{ display: 'flex', gap: 8, alignItems: 'center', color: 'var(--text-muted)' }}>
          <span style={{ width: 8, height: 8, borderRadius: 4, background: p.color || p.fill }} />
          {p.name} : <strong style={{ color: 'var(--text)' }}>{typeof p.value === 'number' ? String(p.value).replace('.', ',') : p.value}{unit}</strong>
        </div>
      ))}
    </div>
  );
}

export function TrendAreaChart({ data, dataKey = 'rate', name = 'Taux de présence', height = 290 }) {
  const values = data.map((d) => d[dataKey]);
  const min = Math.max(0, Math.floor((Math.min(...values, 100) - 6) / 5) * 5);
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
        <defs>
          <linearGradient id="gArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5B9BD5" stopOpacity={0.38} />
            <stop offset="100%" stopColor="#A9CFE8" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={cssVar.border} strokeDasharray="4 6" vertical={false} />
        <XAxis dataKey="label" tick={tick} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={18} />
        <YAxis tick={tick} tickLine={false} axisLine={false} domain={[min, 100]} tickFormatter={(v) => `${v}%`} />
        <Tooltip content={<ChartTooltip unit=" %" />} cursor={{ stroke: '#A9CFE8', strokeWidth: 1.5 }} />
        <Area type="monotone" dataKey={dataKey} name={name} stroke="#5B9BD5" strokeWidth={3} fill="url(#gArea)" animationDuration={1100}
          dot={false} activeDot={{ r: 6, fill: '#5B9BD5', stroke: '#fff', strokeWidth: 3 }} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function DonutChart({ data, height = 230, center }) {
  return (
    <div style={{ position: 'relative', width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius="66%" outerRadius="92%" paddingAngle={3} cornerRadius={8} stroke="none" animationDuration={1000}>
            {data.map((d) => <Cell key={d.name} fill={d.color} />)}
          </Pie>
          <Tooltip content={<ChartTooltip />} />
        </PieChart>
      </ResponsiveContainer>
      {center && (
        <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', pointerEvents: 'none', textAlign: 'center' }}>
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 800, lineHeight: 1.1 }}>{center.value}</div>
            <div className="text-sm text-muted">{center.label}</div>
          </div>
        </div>
      )}
    </div>
  );
}

export function Legend2({ items }) {
  return (
    <div className="stack stack--sm">
      {items.map((i) => (
        <div key={i.name} className="row" style={{ gap: 10 }}>
          <span style={{ width: 10, height: 10, borderRadius: 5, background: i.color }} />
          <span className="grow text-sm">{i.name}</span>
          <strong className="text-sm">{i.display}</strong>
        </div>
      ))}
    </div>
  );
}

export function BarsChart({ data, xKey = 'name', bars, height = 260, unit = '', stacked = false, domain, legend = false }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }} barCategoryGap="28%">
        <CartesianGrid stroke={cssVar.border} strokeDasharray="4 6" vertical={false} />
        <XAxis dataKey={xKey} tick={tick} tickLine={false} axisLine={false} />
        <YAxis tick={tick} tickLine={false} axisLine={false} domain={domain} tickFormatter={(v) => `${v}${unit}`} allowDecimals={false} />
        <Tooltip content={<ChartTooltip unit={unit ? ` ${unit}` : ''} />} cursor={{ fill: 'var(--surface-soft)', opacity: 0.7 }} />
        {legend && <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />}
        {bars.map((b) => (
          <Bar key={b.key} dataKey={b.key} name={b.name} fill={b.color} stackId={stacked ? 's' : undefined} radius={stacked ? 0 : [8, 8, 0, 0]} animationDuration={900} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

export function LinesChart({ data, xKey = 'label', lines, height = 240 }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 12, left: -22, bottom: 0 }}>
        <CartesianGrid stroke={cssVar.border} strokeDasharray="4 6" vertical={false} />
        <XAxis dataKey={xKey} tick={tick} tickLine={false} axisLine={false} />
        <YAxis tick={tick} tickLine={false} axisLine={false} allowDecimals={false} />
        <Tooltip content={<ChartTooltip />} />
        {lines.map((l) => <Line key={l.key} type="monotone" dataKey={l.key} name={l.name} stroke={l.color} strokeWidth={3} dot={{ r: 4, fill: l.color, strokeWidth: 0 }} animationDuration={1000} />)}
      </LineChart>
    </ResponsiveContainer>
  );
}
