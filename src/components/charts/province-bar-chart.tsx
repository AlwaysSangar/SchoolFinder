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

export interface ProvinceChartDatum {
  province: string;
  total: number;
  negeri: number;
  swasta: number;
}

interface ProvinceBarChartProps {
  data: ProvinceChartDatum[];
  height?: number;
}

export function ProvinceBarChart({ data, height = 320 }: ProvinceBarChartProps) {
  const chartData = data.slice(0, 12);

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          margin={{ top: 10, right: 12, left: -12, bottom: 16 }}
        >
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
          <XAxis
            dataKey="province"
            tick={{ fontSize: 11, fill: "#64748b" }}
            tickLine={false}
            axisLine={{ stroke: "#e2e8f0" }}
            interval={0}
            angle={chartData.length > 6 ? -18 : 0}
            textAnchor={chartData.length > 6 ? "end" : "middle"}
            height={chartData.length > 6 ? 52 : 30}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fontSize: 12, fill: "#64748b" }}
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
            stackId="a"
            fill="#4f46e5"
            radius={[0, 0, 0, 0]}
          />
          <Bar
            dataKey="swasta"
            name="SMK Swasta"
            stackId="a"
            fill="#60a5fa"
            radius={[6, 6, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
