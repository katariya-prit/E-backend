import type { ApiPaginated, ApiSuccess, PaginationMeta } from "../types/common.ts";

export class ApiResponse {
  static success<T>(data: T, message?: string): ApiSuccess<T> {
    return message ? { success: true, message, data } : { success: true, data };
  }

  static paginated<T>(data: T[], meta: PaginationMeta): ApiPaginated<T> {
    return { success: true, data, meta };
  }
}