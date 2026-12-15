import { z } from "zod";

export const tokenCountSchema = z.int().nonnegative();
