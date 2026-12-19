"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import Icon from "@/components/ui/Icon";
import { formatCurrency, titleCase } from "@/lib/format";

const COLORS = {
  brown: "#6b4226",
  gold: "#d4a017",
  accent: "#8a6500",
  green: "#3f6b4f",
  red: "#a63d33",
  muted: "#b99a7a",
  ink: "#2c2118",
  line: "#ede0cc",
  soft: "#faf5ec",
};

const PIE_COLORS = [
  COLORS.brown,
  COLORS.gold,
  COLORS.green,
  COLORS.accent,
  COLORS.red,
  COLORS.muted,
  "#c9b79c",
  "#7a5c3e",
];

const AXIS_TICK = { fill: "#7a5c3e", fontSize: 11 };
const TOOLTIP_STYLE = {
  backgroundColor: "#ffffff",
  border: "1px solid #ede0cc",
  borderRadius: 12,
  boxShadow: "0 10px 30px -18px rgba(58, 42, 29, 0.55)",
  color: COLORS.ink,
  fontSize: 12,
};

function ChartCard({ title, description, children }) {
  return (
    <section className="rounded-box border border-base-300 bg-base-100 p-5 shadow-sm sm:p-6">
      <div>
        <h2 className="font-serif text-xl font-semibold text-base-content">{title}</h2>
        {description ? (
          <p className="mt-1 text-sm text-base-content/60">{description}</p>
        ) : null}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function ChartEmpty({ message = "No chart data yet." }) {
  return (
    <div className="flex h-56 flex-col items-center justify-center rounded-box border border-dashed border-base-300 bg-base-200/40 px-4 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-secondary/20 text-primary">
        <Icon name="dashboard" className="h-5 w-5" />
      </span>
      <p className="mt-3 text-sm font-medium text-base-content/70">{message}</p>
      <p className="mt-1 text-xs text-base-content/50">
        Data will appear here as activity is recorded.
      </p>
    </div>
  );
}

function shorten(value, length = 16) {
  const text = String(value || "");
  return text.length > length ? `${text.slice(0, length - 1)}…` : text;
}

export function MonthlyRevenueChart({
  data = [],
  title = "Monthly revenue",
  description = "Payments received over the last months.",
}) {
  const rows = Array.isArray(data) ? data.filter((item) => item?.month) : [];

  return (
    <ChartCard title={title} description={description}>
      {rows.length === 0 ? (
        <ChartEmpty message="No revenue recorded yet." />
      ) : (
        <div className="h-64 w-full" style={{ minWidth: 0 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid stroke={COLORS.line} strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="month" tick={AXIS_TICK} tickLine={false} axisLine={false} />
              <YAxis
                tick={AXIS_TICK}
                tickLine={false}
                axisLine={false}
                width={64}
                tickFormatter={(value) => formatCurrency(value)}
              />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                cursor={{ fill: "rgba(212, 160, 23, 0.12)" }}
                formatter={(value) => [formatCurrency(value), "Revenue"]}
              />
              <Bar dataKey="revenue" fill={COLORS.gold} radius={[6, 6, 0, 0]} maxBarSize={48} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartCard>
  );
}

export function StatusDistributionChart({
  data = [],
  title = "Booking status distribution",
  description = "How bookings are spread across each status.",
}) {
  const rows = Array.isArray(data) ? data.filter((item) => item?.status) : [];

  return (
    <ChartCard title={title} description={description}>
      {rows.length === 0 ? (
        <ChartEmpty message="No booking statuses to show." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-[1.1fr_0.9fr] sm:items-center">
          <div className="h-56 w-full" style={{ minWidth: 0 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={rows}
                  dataKey="count"
                  nameKey="status"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={2}
                  stroke="#ffffff"
                  strokeWidth={2}
                >
                  {rows.map((entry, index) => (
                    <Cell key={entry.status} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(value, name) => [value, titleCase(name)]}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="space-y-2">
            {rows.map((entry, index) => (
              <li key={entry.status} className="flex items-center justify-between gap-3 text-sm">
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: PIE_COLORS[index % PIE_COLORS.length] }}
                  />
                  <span className="truncate text-base-content/70">{titleCase(entry.status)}</span>
                </span>
                <span className="font-semibold text-base-content">{entry.count}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </ChartCard>
  );
}

export function PopularPackagesChart({
  data = [],
  title = "Popular packages",
  description = "Packages with the most booking requests.",
}) {
  const rows = Array.isArray(data) ? data.filter((item) => item?.name) : [];

  return (
    <ChartCard title={title} description={description}>
      {rows.length === 0 ? (
        <ChartEmpty message="No package bookings yet." />
      ) : (
        <div className="h-64 w-full" style={{ minWidth: 0 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={rows}
              layout="vertical"
              margin={{ top: 4, right: 16, left: 0, bottom: 0 }}
            >
              <CartesianGrid stroke={COLORS.line} strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" allowDecimals={false} tick={AXIS_TICK} tickLine={false} axisLine={false} />
              <YAxis
                type="category"
                dataKey="name"
                width={116}
                tick={AXIS_TICK}
                tickLine={false}
                axisLine={false}
                tickFormatter={(value) => shorten(value, 16)}
              />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                cursor={{ fill: "rgba(107, 66, 38, 0.08)" }}
                formatter={(value) => [value, "Bookings"]}
              />
              <Bar dataKey="count" fill={COLORS.brown} radius={[0, 6, 6, 0]} maxBarSize={22} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartCard>
  );
}

export function BookingsPerManagerChart({
  data = [],
  title = "Bookings per manager",
  description = "Which catering partners receive the most bookings.",
}) {
  const rows = Array.isArray(data) ? data.filter((item) => item?.manager) : [];

  return (
    <ChartCard title={title} description={description}>
      {rows.length === 0 ? (
        <ChartEmpty message="No manager bookings yet." />
      ) : (
        <div className="h-64 w-full" style={{ minWidth: 0 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid stroke={COLORS.line} strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="manager"
                tick={AXIS_TICK}
                tickLine={false}
                axisLine={false}
                interval={0}
                height={48}
                tickFormatter={(value) => shorten(value, 12)}
              />
              <YAxis allowDecimals={false} tick={AXIS_TICK} tickLine={false} axisLine={false} width={32} />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                cursor={{ fill: "rgba(212, 160, 23, 0.12)" }}
                formatter={(value) => [value, "Bookings"]}
              />
              <Bar dataKey="count" fill={COLORS.accent} radius={[6, 6, 0, 0]} maxBarSize={44} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartCard>
  );
}
