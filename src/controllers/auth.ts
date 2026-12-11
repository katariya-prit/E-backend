import type { FastifyReply, FastifyRequest } from "fastify";
import type { AuthService } from "../services/auth.ts";
import type { AuthUser, JwtPayload, LoginInput, RegisterInput } from "../types/auth.ts";
import { AuthCookies } from "../utils/cookies.ts";
import { UnauthorizedError } from "../utils/errors.ts";
import { BaseController } from "./base.ts";

export class AuthController extends BaseController {
    constructor(private readonly authService: AuthService) {
        super();
    }

    private signAccessToken(request: FastifyRequest, user: AuthUser) {
        const payload: JwtPayload = { sub: user.id, role: user.role };
        return request.server.jwt.sign(payload);
    }

    register = async (request: FastifyRequest<{ Body: RegisterInput }>, reply: FastifyReply) => {
        const user = await this.authService.register(request.body);
        return this.created(reply, user, "Account created");
    };

    login = async (request: FastifyRequest<{ Body: LoginInput }>, reply: FastifyReply) => {
        const user = await this.authService.login(request.body);
        const refreshToken = await this.authService.createRefreshToken(user.id);

        AuthCookies.set(reply, this.signAccessToken(request, user), refreshToken);
        return this.ok(reply, user, "Logged in");
    };

    refresh = async (request: FastifyRequest, reply: FastifyReply) => {
        const token = request.cookies.refresh_token;
        if (!token) throw new UnauthorizedError("Please log in first");

        const { user, refreshToken } = await this.authService.rotateRefreshToken(token);

        AuthCookies.set(reply, this.signAccessToken(request, user), refreshToken);
        return this.ok(reply, user);
    };

    logout = async (request: FastifyRequest, reply: FastifyReply) => {
        const token = request.cookies.refresh_token;
        if (token) await this.authService.revokeRefreshToken(token);

        AuthCookies.clear(reply);
        return this.noContent(reply);
    };

    me = async (request: FastifyRequest, reply: FastifyReply) => {
        const user = await this.authService.getUserById(request.user.sub);
        return this.ok(reply, user);
    };
}