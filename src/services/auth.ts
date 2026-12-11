import { Prisma } from "@prisma/client";
import type { AuthUser, LoginInput, RegisterInput } from "../types/auth.ts";
import { ConflictError, UnauthorizedError } from "../utils/errors.ts";
import { PasswordHasher } from "../utils/password.ts";
import { TokenHelper } from "../utils/tokens.ts";
import { BaseService } from "./base.ts";

export class AuthService extends BaseService {
    private static readonly REFRESH_DAYS = 7;

    private static readonly userSelect = {
        id: true,
        name: true,
        email: true,
        role: true,
        phone: true,
        address: true,
        avatar: true,
    } satisfies Prisma.UserSelect;

    private static readonly dummyHash = PasswordHasher.hash("dummy-password-for-timing");

    async register(input: RegisterInput): Promise<AuthUser> {
        const { password, ...rest } = input;

        try {
            return await this.prisma.user.create({
                data: {
                    ...rest,
                    password: await PasswordHasher.hash(password),
                },
                select: AuthService.userSelect,
            });
        } catch (error) {
            if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
                throw new ConflictError("Email is already registered");
            }
            throw error;
        }
    }

    async login(input: LoginInput): Promise<AuthUser> {
        const user = await this.prisma.user.findUnique({ where: { email: input.email } });

        const hash = user?.password ?? (await AuthService.dummyHash);
        const valid = await PasswordHasher.verify(hash, input.password);

        if (!user || !valid) throw new UnauthorizedError("Invalid email or password");

        return {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            phone: user.phone,
            address: user.address,
            avatar: user.avatar,
        };
    }

    async getUserById(id: string): Promise<AuthUser> {
        const user = await this.prisma.user.findUnique({
            where: { id },
            select: AuthService.userSelect,
        });
        if (!user) throw new UnauthorizedError("User not found");
        return user;
    }

    async createRefreshToken(userId: string) {
        const token = TokenHelper.generateRefreshToken();

        await this.prisma.refreshToken.create({
            data: {
                tokenHash: TokenHelper.hash(token),
                userId,
                expiresAt: new Date(Date.now() + AuthService.REFRESH_DAYS * 24 * 60 * 60 * 1000),
            },
        });

        return token;
    }

    async rotateRefreshToken(token: string): Promise<{ user: AuthUser; refreshToken: string }> {
        const stored = await this.prisma.refreshToken.findUnique({
            where: { tokenHash: TokenHelper.hash(token) },
            include: { user: { select: AuthService.userSelect } },
        });

        if (!stored) throw new UnauthorizedError("Invalid session");

        if (stored.revokedAt) {
            await this.prisma.refreshToken.updateMany({
                where: { userId: stored.userId, revokedAt: null },
                data: { revokedAt: new Date() },
            });
            throw new UnauthorizedError("Invalid session");
        }

        if (stored.expiresAt < new Date()) throw new UnauthorizedError("Session expired");

        await this.prisma.refreshToken.update({
            where: { id: stored.id },
            data: { revokedAt: new Date() },
        });

        return { user: stored.user, refreshToken: await this.createRefreshToken(stored.userId) };
    }

    async revokeRefreshToken(token: string) {
        await this.prisma.refreshToken.updateMany({
            where: { tokenHash: TokenHelper.hash(token), revokedAt: null },
            data: { revokedAt: new Date() },
        });
    }
}