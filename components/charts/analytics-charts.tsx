"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const COLORS = ["#2563eb", "#84cc16", "#f97316", "#ec4899", "#0ea5e9"];

export function TrendLineChart({
  data,
}: {
  data: { month: string; kg: number; value: number }[];
}) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -14 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e8ebf1" />
        <XAxis dataKey="month" tick={{ fontSize: 10 }} />
        <YAxis tick={{ fontSize: 10 }} />
        <Tooltip contentStyle={{ fontSize: 12 }} />
        <Legend wrapperStyle={{ fontSize: 11 }} />
        <Line type="monotone" dataKey="kg" name="kg" stroke={COLORS[0]} strokeWidth={2} dot={false} />
        <Line type="monotone" dataKey="value" name="nilai (Rp)" stroke={COLORS[1]} strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function MixStackChart({
  data,
}: {
  data: { month: string; categories: { name: string; kg: number }[] }[];
}) {
  const names = [...new Set(data.flatMap((d) => d.categories.map((c) => c.name)))].slice(0, 5);
  const rows = data.map((d) => {
    const row: Record<string, number | string> = { month: d.month };
    for (const n of names) row[n] = d.categories.find((c) => c.name === n)?.kg ?? 0;
    return row;
  });
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: -14 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e8ebf1" />
        <XAxis dataKey="month" tick={{ fontSize: 10 }} />
        <YAxis tick={{ fontSize: 10 }} />
        <Tooltip contentStyle={{ fontSize: 12 }} />
        <Legend wrapperStyle={{ fontSize: 11 }} />
        {names.map((n, i) => (
          <Bar key={n} dataKey={n} stackId="a" fill={COLORS[i % COLORS.length]} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

export function MarginLineChart({
  data,
}: {
  data: { month: string; buyPerKg: number; sellPerKg: number; margin: number }[];
}) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -14 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e8ebf1" />
        <XAxis dataKey="month" tick={{ fontSize: 10 }} />
        <YAxis tick={{ fontSize: 10 }} />
        <Tooltip contentStyle={{ fontSize: 12 }} />
        <Legend wrapperStyle={{ fontSize: 11 }} />
        <Line type="monotone" dataKey="buyPerKg" name="beli/kg" stroke={COLORS[2]} strokeWidth={2} dot={false} />
        <Line type="monotone" dataKey="sellPerKg" name="jual/kg" stroke={COLORS[0]} strokeWidth={2} dot={false} />
        <Line type="monotone" dataKey="margin" name="margin/kg" stroke={COLORS[3]} strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

