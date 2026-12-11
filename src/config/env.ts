import "dotenv/config";
import { z } from "zod";

const schema = z.object({
    NODE_ENV: z.enum(["development", "production"]).default("development"),
    HOST: z.string().default("localhost"),
    PORT: z.coerce.number().default(3000),
    CLIENT_URL: z.url(),
    JWT_SECRET: z.string().min(32),
});

const result = schema.safeParse(process.env);

if (!result.success) {
    console.error(z.prettifyError(result.error));
    process.exit(1);
}

export const env = result.data;