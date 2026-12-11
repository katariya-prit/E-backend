import "dotenv/config";

function required(key: string): string {
  const value = process.env[key];
  if (!value) throw new Error(`${key} .env ma set nathi`);
  return value;
}

export function getDatabaseUrl(
  isProduction = process.env.NODE_ENV === "production",
): string {
  if (isProduction) return required("ONLINE_DATABASE_URL");

  const user = encodeURIComponent(required("DB_USERNAME"));
  const password = encodeURIComponent(required("DB_PASSWORD"));

  return `postgresql://${user}:${password}@${required("DB_HOST")}:${required("DB_PORT")}/${required("DB_NAME")}`;
}