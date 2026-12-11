import type { FastifyReply } from "fastify";
import type { PaginationMeta } from "../types/common.ts";
import { ApiResponse } from "../utils/response.ts";

export abstract class BaseController {
  protected ok<T>(reply: FastifyReply, data: T, message?: string) {
    return reply.status(200).send(ApiResponse.success(data, message));
  }

  protected created<T>(reply: FastifyReply, data: T, message?: string) {
    return reply.status(201).send(ApiResponse.success(data, message));
  }

  protected paginated<T>(reply: FastifyReply, data: T[], meta: PaginationMeta) {
    return reply.status(200).send(ApiResponse.paginated(data, meta));
  }

  protected noContent(reply: FastifyReply) {
    return reply.status(204).send();
  }
}