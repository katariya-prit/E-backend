import { z } from "zod";

export class ApiSchema {
    static success<T extends z.ZodType>(data: T) {
        return z.object({
            success: z.literal(true),
            message: z.string().optional(),
            data,
        });
    }

    static paginated<T extends z.ZodType>(item: T) {
        return z.object({
            success: z.literal(true),
            data: z.array(item),
            meta: z.object({
                page: z.number(),
                limit: z.number(),
                total: z.number(),
                totalPages: z.number(),
            }),
        });
    }
}

export class CommonSchema {
    static readonly idParam = z.object({ id: z.uuid() });

    static readonly pagination = z.object({
        page: z.coerce.number().int().min(1).default(1),
        limit: z.coerce.number().int().min(1).max(100).default(20),
    });
}