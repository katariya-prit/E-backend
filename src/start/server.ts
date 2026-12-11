import { buildApp } from "./app.ts";
import { env } from "../config/env.ts";

const app = await buildApp();

try {
    await app.listen({
        port: env.PORT,
        host: env.HOST,
        listenTextResolver: (address) =>
            env.NODE_ENV === "development"
                ? `Server running at http://localhost:${env.PORT}`
                : `Server listening at ${address}`,
    });
    await app.ready();
    console.log(app.printRoutes());
} catch (error) {
    app.log.error(error);
    process.exit(1);
}

for (const signal of ["SIGINT", "SIGTERM"] as const) {
    process.once(signal, async () => {
        await app.close();
        process.exit(0);
    });
}