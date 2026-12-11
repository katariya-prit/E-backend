import { z } from "zod";
import { ApiSchema } from "./common.ts";

const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email"));

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((value) => value || undefined);

const optionalUrl = z
  .union([z.literal(""), z.url("Enter a valid image URL")])
  .optional()
  .transform((value) => value || undefined);

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(50),
  email,
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128)
    .regex(/[A-Za-z]/, "Password must contain a letter")
    .regex(/[0-9]/, "Password must contain a number"),
  phone: optionalText(20),
  address: optionalText(200),
  avatar: optionalUrl,
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password").max(128),
});

export const authUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: z.enum(["CUSTOMER", "ADMIN"]),
  phone: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  avatar: z.string().nullable().optional(),
});

export const authUserResponseSchema = ApiSchema.success(authUserSchema);