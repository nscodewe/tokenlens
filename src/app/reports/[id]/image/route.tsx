import { ImageResponse } from "next/og";
import { dollars } from "@/lib/analyzer/report";
import { loadReport } from "@/services/reports";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const data = await loadReport((await params).id, process.env);
  if (!data || data === "unavailable") return new Response(null, { status: data ? 503 : 404 });
  const amount = dollars(data.monthly);
  return new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", background: "#0B101B", color: "white",
      flexDirection: "column", padding: 80, justifyContent: "space-between", borderLeft: "18px solid #6366F1" }}>
      <div style={{ fontSize: 44 }}>{data.example ? "TokenLens  /  Example" : "TokenLens  /  Cost report"}</div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ fontSize: Math.min(110, 1350 / amount.length), color: "#34D399" }}>{amount}</div>
        <div style={{ fontSize: 50 }}>Estimated monthly AI savings</div>
      </div>
      <div style={{ fontSize: 30, color: "#B6C1D5" }}>{"USD list prices as of " + data.checked}</div>
    </div>, { width: 1200, height: 630 });
}
