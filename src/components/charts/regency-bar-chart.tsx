"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { RegencyChartDatum } from "@/services/schools";

interface RegencyBarChartProps {
  data: RegencyChartDatum[];
  height?: number;
}

export function RegencyBarChart({ data, height = 340 }: RegencyBarChartProps) {
  const topRegencies = data.slice(0, 10);

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={topRegencies}
          layout="vertical"
          margin={{ top: 8, right: 16, left: 8, bottom: 8 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            horizontal={false}
            stroke="#e2e8f0"
          />
          <XAxis
            type="number"
            allowDecimals={false}
            tick={{ fontSize: 11, fill: "#64748b" }}
            tickLine={false}
            axisLine={{ stroke: "#e2e8f0" }}
          />
          <YAxis
            type="category"
            dataKey="regency"
            width={136}
            tick={{ fontSize: 11, fill: "#334155" }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            contentStyle={{
              borderRadius: "10px",
              border: "1px solid #e2e8f0",
              boxShadow: "0 4px 12px rgba(15, 23, 42, 0.08)",
              fontSize: "12px",
            }}
          />
          <Legend verticalAlign="top" height={28} />
          <Bar
            dataKey="negeri"
            name="SMK Negeri"
            stackId="reg"
            fill="#4f46e5"
            radius={[0, 0, 0, 0]}
          />
          <Bar
            dataKey="swasta"
            name="SMK Swasta"
            stackId="reg"
            fill="#60a5fa"
            radius={[0, 6, 6, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
