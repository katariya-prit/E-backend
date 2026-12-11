import { createHash, randomBytes } from "node:crypto";

export class TokenHelper {
  static generateRefreshToken() {
    return randomBytes(48).toString("base64url");
  }

  static hash(token: string) {
    return createHash("sha256").update(token).digest("hex");
  }
}