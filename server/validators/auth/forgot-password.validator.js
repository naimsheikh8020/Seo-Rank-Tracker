
import { z } from "zod";

const forgotPasswordSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
});

export default forgotPasswordSchema;
