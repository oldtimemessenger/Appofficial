import { createRoot } from "react-dom/client";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

const roots = new WeakMap();
const AX = {
  fontSize: 10.5,
  fill: "#64748b",
  fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'SF Pro Text', sans-serif",
};
const GRID = "rgba(15, 23, 42, 0.08)";
const ACCENT = "#0066ff";
const ACCENT_SOFT = "#38bdf8";

function formatShortX(value) {
  const text = String(value ?? "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    const [, m, d] = text.split("-");
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${months[Math.max(0, Number(m) - 1)] || m} ${Number(d)}`;
  }
  if (/^\d{1,2}$/.test(text)) {
    const hour = Number(text);
    if (hour === 0) return "12a";
    if (hour === 12) return "12p";
    return hour < 12 ? `${hour}a` : `${hour - 12}p`;
  }
  return text;
}

function formatCompactY(value, yPercent) {
  if (yPercent) return `${value}%`;
  const n = Number(value);
  if (!Number.isFinite(n)) return String(value ?? "");
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (Math.abs(n) >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return String(Math.round(n));
}

function StudioTooltip({ active, payload, label, yLabel, yPercent }) {
  if (!active || !payload?.length) return null;
  const raw = payload[0]?.value;
  const formatted = yPercent
    ? `${Number(raw || 0).toFixed(1).replace(/\.0$/, "")}%`
    : Number(raw || 0).toLocaleString("en-US");
  return (
    <div
      style={{
        background: "rgba(15, 23, 42, 0.94)",
        color: "#ffffff",
        borderRadius: 10,
        padding: "7px 10px",
        boxShadow: "0 8px 24px rgba(15, 23, 42, 0.22)",
        border: "1px solid rgba(255, 255, 255, 0.1)",
        fontSize: 12,
        lineHeight: 1.35,
        fontVariantNumeric: "tabular-nums",
      }}
    >
      <div style={{ color: "rgba(226, 232, 240, 0.78)", fontSize: 10.5, marginBottom: 2 }}>
        {formatShortX(label)}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, fontSize: 13 }}>
        <span
          style={{
            width: 7,
            height: 7,
            borderRadius: "50%",
            background: ACCENT_SOFT,
            display: "inline-block",
          }}
        />
        <span>{formatted}</span>
        <span style={{ fontWeight: 500, color: "rgba(226, 232, 240, 0.85)", fontSize: 11 }}>
          {yLabel}
        </span>
      </div>
    </div>
  );
}

let gradientSeq = 0;

function Chart({ kind, data, xKey, yKey, xLabel, yLabel, yPercent, height = 200 }) {
  const safeData = Array.isArray(data) ? data : [];
  const gradId = `ap-grad-${++gradientSeq}`;
  const compact = height <= 140;
  const margin = compact
    ? { top: 8, right: 8, bottom: 4, left: -12 }
    : { top: 12, right: 12, bottom: 8, left: -4 };

  const axes = [
    <CartesianGrid key="g" stroke={GRID} strokeDasharray="3 4" vertical={false} />,
    <XAxis
      key="x"
      dataKey={xKey}
      tick={AX}
      tickFormatter={formatShortX}
      tickLine={false}
      axisLine={false}
      minTickGap={22}
      dy={4}
    />,
    <YAxis
      key="y"
      tick={AX}
      tickLine={false}
      axisLine={false}
      allowDecimals={false}
      width={compact ? 38 : 44}
      tickFormatter={v => formatCompactY(v, yPercent)}
      {...(yPercent ? { domain: [0, 100], ticks: [0, 25, 50, 75, 100] } : {})}
    />,
    <Tooltip
      key="t"
      cursor={
        kind === "bar"
          ? { fill: "rgba(0, 102, 255, 0.08)", radius: 6 }
          : { stroke: "rgba(0, 102, 255, 0.35)", strokeWidth: 1.25, strokeDasharray: "3 3" }
      }
      content={<StudioTooltip yLabel={yLabel || xLabel || "Value"} yPercent={yPercent} />}
    />,
  ];

  return (
    <ResponsiveContainer width="100%" height={height}>
      {kind === "bar" ? (
        <BarChart data={safeData} margin={margin} barCategoryGap="24%">
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={ACCENT} stopOpacity={0.95} />
              <stop offset="100%" stopColor={ACCENT_SOFT} stopOpacity={0.68} />
            </linearGradient>
          </defs>
          {axes}
          <Bar
            dataKey={yKey}
            fill={`url(#${gradId})`}
            radius={[6, 6, 2, 2]}
            maxBarSize={20}
            isAnimationActive={false}
          />
        </BarChart>
      ) : (
        <AreaChart data={safeData} margin={margin}>
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={ACCENT} stopOpacity={0.28} />
              <stop offset="70%" stopColor={ACCENT_SOFT} stopOpacity={0.07} />
              <stop offset="100%" stopColor={ACCENT_SOFT} stopOpacity={0} />
            </linearGradient>
          </defs>
          {axes}
          <Area
            type="monotone"
            dataKey={yKey}
            stroke={ACCENT}
            strokeWidth={2.4}
            fill={`url(#${gradId})`}
            dot={safeData.length <= 14 ? { r: 2.8, fill: "#ffffff", stroke: ACCENT, strokeWidth: 2 } : false}
            activeDot={{ r: 5, fill: ACCENT, stroke: "#ffffff", strokeWidth: 2.5 }}
            isAnimationActive={false}
          />
        </AreaChart>
      )}
    </ResponsiveContainer>
  );
}

export function mountStudioChart(el, props) {
  if (!el) return;
  let root = roots.get(el);
  if (!root) {
    root = createRoot(el);
    roots.set(el, root);
  }
  root.render(
    <Chart
      {...props}
      height={Math.max(108, Math.round(el.getBoundingClientRect().height) || 200)}
    />
  );
}

export function unmountStudioChart(el) {
  const root = el && roots.get(el);
  if (root) {
    roots.delete(el);
    setTimeout(() => root.unmount(), 0);
  }
}
