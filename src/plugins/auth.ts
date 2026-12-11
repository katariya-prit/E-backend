import cookie from "@fastify/cookie";
import jwt from "@fastify/jwt";
import type { FastifyReply, FastifyRequest } from "fastify";
import fp from "fastify-plugin";
import { env } from "../config/env.ts";
import type { JwtPayload } from "../types/auth.ts";
import { ForbiddenError, UnauthorizedError } from "../utils/errors.ts";

declare module "@fastify/jwt" {
    interface FastifyJWT {
        payload: JwtPayload;
        user: JwtPayload;
    }
}

declare module "fastify" {
    interface FastifyInstance {
        authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
        requireAdmin: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
    }
}

export default fp(async (app) => {
    await app.register(cookie);
    await app.register(jwt, {
        secret: env.JWT_SECRET,
        cookie: { cookieName: "access_token", signed: false },
        sign: { expiresIn: "15m" },
    });

    app.decorate("authenticate", async (request: FastifyRequest) => {
        try {
            await request.jwtVerify();
        } catch {
            throw new UnauthorizedError("Please log in first");
        }
    });

    app.decorate("requireAdmin", async (request: FastifyRequest) => {
        if (request.user.role !== "ADMIN") {
            throw new ForbiddenError("You do not have permission");
        }
    });
});