
import { z } from "zod";

const resetPasswordSchema = z.object({
  email: z.string().trim().email().toLowerCase(),

  otp: z.string().regex(/^\d{6}$/, "OTP must be 6 digits"),

  password: z.string().min(8).max(100),
});

export default resetPasswordSchema;
