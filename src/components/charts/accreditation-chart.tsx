"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { AccreditationChartDatum } from "@/services/schools";

const ACCREDITATION_COLORS: Record<string, string> = {
  A: "#4f46e5",
  B: "#6366f1",
  C: "#60a5fa",
  "BELUM TERAKREDITASI": "#94a3b8",
  "Belum tersedia": "#cbd5e1",
};

interface AccreditationChartProps {
  data: AccreditationChartDatum[];
  height?: number;
}

export function AccreditationChart({
  data,
  height = 340,
}: AccreditationChartProps) {
  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 12, right: 12, left: -12, bottom: 12 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="#e2e8f0"
          />
          <XAxis
            dataKey="accreditation"
            tick={{ fontSize: 12, fill: "#475569" }}
            tickLine={false}
            axisLine={{ stroke: "#e2e8f0" }}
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
          <Bar dataKey="total" name="Jumlah Sekolah" radius={[6, 6, 0, 0]}>
            {data.map((item) => (
              <Cell
                key={item.accreditation}
                fill={ACCREDITATION_COLORS[item.accreditation] ?? "#818cf8"}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
