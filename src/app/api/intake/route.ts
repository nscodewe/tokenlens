import "server-only";
import { handleIntake } from "@/services/intake/handler";

export const maxDuration = 30;

export function POST(request: Request) {
  return handleIntake(request, process.env);
}
