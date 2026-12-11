import type { z } from "zod";
import type { CommonSchema } from "../validators/common.ts";

export type IdParam = z.infer<typeof CommonSchema.idParam>;
export type PaginationQuery = z.infer<typeof CommonSchema.pagination>;

export interface PaginationMeta {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface ApiSuccess<T> {
    success: true;
    message?: string;
    data: T;
}

export interface ApiPaginated<T> {
    success: true;
    data: T[];
    meta: PaginationMeta;
}