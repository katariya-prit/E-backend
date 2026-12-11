import type { FastifyReply } from "fastify";
import { env } from "../config/env.ts";

export class AuthCookies {
  private static isProd = env.NODE_ENV === "production";

  private static base = {
    httpOnly: true,
    secure: AuthCookies.isProd,
    sameSite: AuthCookies.isProd ? ("none" as const) : ("lax" as const),
  };

  static set(reply: FastifyReply, accessToken: string, refreshToken: string) {
    reply
      .setCookie("access_token", accessToken, { ...this.base, path: "/", maxAge: 15 * 60 })
      .setCookie("refresh_token", refreshToken, {
        ...this.base,
        path: "/api/auth",
        maxAge: 7 * 24 * 60 * 60,
      });
  }

  static clear(reply: FastifyReply) {
    reply
      .clearCookie("access_token", { ...this.base, path: "/" })
      .clearCookie("refresh_token", { ...this.base, path: "/api/auth" });
  }
}