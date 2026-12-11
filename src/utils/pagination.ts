import type { PaginationMeta, PaginationQuery } from "../types/common.ts";

export class Pagination {
  static skip(query: PaginationQuery) {
    return (query.page - 1) * query.limit;
  }

  static meta(total: number, query: PaginationQuery): PaginationMeta {
    return {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    };
  }
}