import Fastify from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import { serializerCompiler, validatorCompiler } from "fastify-type-provider-zod";
import { env } from "../config/env.ts";
import errorPlugin from "../plugins/errors.ts";
import prismaPlugin from "../plugins/prisma.ts";
import { routes } from "./routes.ts";
import authPlugin from "../plugins/auth.ts";

export async function buildApp() {
    const app = Fastify({
        logger:
            env.NODE_ENV === "development"
                ? {
                    transport: {
                        target: "pino-pretty",
                        options: { translateTime: "SYS:HH:MM:ss", ignore: "pid,hostname" },
                    },
                }
                : true,
    });

    app.setValidatorCompiler(validatorCompiler);
    app.setSerializerCompiler(serializerCompiler);

    await app.register(helmet);
    await app.register(cors, { origin: env.CLIENT_URL, credentials: true });
    await app.register(rateLimit, { max: 100, timeWindow: "1 minute" });
    await app.register(errorPlugin);
    await app.register(authPlugin);
    await app.register(prismaPlugin);

    await app.register(routes, { prefix: "/api" });

    return app;
}