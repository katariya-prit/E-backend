import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { AuthController } from "../controllers/auth.ts";
import { AuthService } from "../services/auth.ts";
import { authUserResponseSchema, loginSchema, registerSchema } from "../validators/auth.ts";

async function authRoutes(app: FastifyInstance) {
    const router = app.withTypeProvider<ZodTypeProvider>();
    const controller = new AuthController(new AuthService(app.prisma));

    router.post("/register", {
        schema: { body: registerSchema, response: { 201: authUserResponseSchema } },
        handler: controller.register,
    });

    router.post("/login", {
        schema: { body: loginSchema, response: { 200: authUserResponseSchema } },
        config: { rateLimit: { max: 5, timeWindow: "1 minute" } },
        handler: controller.login,
    });

    router.post("/refresh", {
        schema: { response: { 200: authUserResponseSchema } },
        config: { rateLimit: { max: 20, timeWindow: "1 minute" } },
        handler: controller.refresh,
    });

    router.post("/logout", { handler: controller.logout });

    router.get("/me", {
        onRequest: [app.authenticate],
        schema: { response: { 200: authUserResponseSchema } },
        handler: controller.me,
    });
}

export const routes = async (app: FastifyInstance) => {
    app.get("/health", async () => ({ status: "ok" }));

    await app.register(authRoutes, { prefix: "/auth" });
};
