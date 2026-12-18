import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis } from "recharts";
import type { Report } from "@/lib/analyzer/report";

export default function SavingsChart({ items }: { items: Report["contributions"] }) {
  const signed = items.some(item => item.width < 0);
  return (
    <div className="absolute inset-0" aria-hidden>
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <BarChart layout="vertical" data={items} accessibilityLayer={false}
          margin={{ top: 0, left: 0, right: 0, bottom: 0 }}>
          <XAxis hide type="number" domain={[signed ? -100 : 0, 100]} />
          <YAxis hide type="category" dataKey="name" />
          <Bar dataKey="width" fill="var(--savings)" barSize={10} radius={4}
            background={{ fill: "#283348", radius: 4 }} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
