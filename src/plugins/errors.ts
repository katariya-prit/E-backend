import type { FastifyError } from "fastify";
import fp from "fastify-plugin";
import { hasZodFastifySchemaValidationErrors } from "fastify-type-provider-zod";

export default fp(async (app) => {
    app.setErrorHandler((error: FastifyError, request, reply) => {
        if (hasZodFastifySchemaValidationErrors(error)) {
            return reply.status(400).send({
                success: false,
                message: "Validation failed",
                errors: error.validation.map((issue) => ({
                    field: issue.instancePath.slice(1),
                    message: issue.message,
                })),
            });
        }

        const status = error.statusCode ?? 500;
        if (status >= 500) request.log.error(error);

        return reply.status(status).send({
            success: false,
            message: status < 500 ? error.message : "Server error",
        });
    });

    app.setNotFoundHandler((request, reply) => {
        reply.status(404).send({ success: false, message: "Route not found" });
    });
});