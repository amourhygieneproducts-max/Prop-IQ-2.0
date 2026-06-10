"use client"

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

interface TrendsChartProps {
  data: { month: string; dscr: number; ltv: number; icr: number }[];
}

export function TrendsChart({ data }: TrendsChartProps) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart
        data={data}
        margin={{
          top: 5,
          right: 30,
          left: 20,
          bottom: 5,
        }}
      >
        <CartesianGrid strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="month" />
        <YAxis />
        <Tooltip
          contentStyle={{
            background: "hsl(var(--background))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "var(--radius)",
          }}
        />
        <Legend />
        <Line
          type="monotone"
          dataKey="dscr"
          name="DSCR"
          stroke="hsl(var(--chart-1))"
          strokeWidth={2}
        />
        <Line
          type="monotone"
          dataKey="icr"
          name="ICR"
          stroke="hsl(var(--chart-2))"
          strokeWidth={2}
        />
        <Line
          type="monotone"
          dataKey="ltv"
          name="LTV (%)"
          stroke="hsl(var(--chart-5))"
          strokeWidth={2}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
