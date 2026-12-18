import "server-only";
import { saveReport } from "@/services/reports";

export function POST(request: Request) {
  return saveReport(request, process.env);
}
