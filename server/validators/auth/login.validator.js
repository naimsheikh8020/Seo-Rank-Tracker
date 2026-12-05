import { z } from "zod";

const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1).max(100),
});

export default loginSchema;