const BASE_URL = process.env.TEST_BASE_URL ?? "http://localhost:3000";

type Json = Record<string, any>;

class CookieJar {
    private cookies = new Map<string, string>();

    update(response: Response) {
        for (const line of response.headers.getSetCookie()) {
            const [pair, ...attributes] = line.split(";").map((part) => part.trim());
            const index = pair.indexOf("=");
            const name = pair.slice(0, index);
            const value = pair.slice(index + 1);
            const expired = attributes.some(
                (attribute) => /^max-age=0$/i.test(attribute) || /^expires=.*1970/i.test(attribute),
            );

            if (!value || expired) this.cookies.delete(name);
            else this.cookies.set(name, value);
        }
    }

    get(name: string) {
        return this.cookies.get(name);
    }

    set(name: string, value: string) {
        this.cookies.set(name, value);
    }

    header() {
        return [...this.cookies].map(([name, value]) => `${name}=${value}`).join("; ");
    }
}

async function request(
    method: string,
    path: string,
    options: { body?: Json; jar?: CookieJar } = {},
) {
    const headers: Record<string, string> = {};
    if (options.body) headers["content-type"] = "application/json";

    const cookie = options.jar?.header();
    if (cookie) headers.cookie = cookie;

    const response = await fetch(`${BASE_URL}${path}`, {
        method,
        headers,
        body: options.body ? JSON.stringify(options.body) : undefined,
    });

    options.jar?.update(response);

    const text = await response.text();
    const data: Json | null = text ? JSON.parse(text) : null;

    return { status: response.status, data };
}

let passed = 0;
let failed = 0;

function expect(name: string, condition: boolean, detail?: unknown) {
    if (condition) {
        passed++;
        console.log(`  PASS  ${name}`);
    } else {
        failed++;
        console.log(`  FAIL  ${name}`);
        if (detail !== undefined) console.log("        ", JSON.stringify(detail));
    }
}

const email = `test.${Date.now()}@example.com`;
const password = "Test1234pass";
const jar = new CookieJar();

console.log(`\nTesting ${BASE_URL}\n`);

console.log("Health");
let r = await request("GET", "/api/health");
expect("GET /api/health returns 200", r.status === 200, r);

console.log("\nRegister");
r = await request("POST", "/api/auth/register", { body: { name: "Test User", email, password } });
expect("register returns 201", r.status === 201, r);
expect("response has no password", r.data?.data && !("password" in r.data.data), r.data);
expect("new user role is CUSTOMER", r.data?.data?.role === "CUSTOMER", r.data);

r = await request("POST", "/api/auth/register", { body: { name: "Test User", email, password } });
expect("duplicate email returns 409", r.status === 409, r);

r = await request("POST", "/api/auth/register", { body: { name: "a", email: "bad", password: "1" } });
expect("invalid input returns 400", r.status === 400, r);
expect("400 contains field errors", Array.isArray(r.data?.errors) && r.data.errors.length > 0, r.data);

r = await request("POST", "/api/auth/register", {
    body: { name: "Sneaky", email: `sneaky.${Date.now()}@example.com`, password, role: "ADMIN" },
});
expect("sending role ADMIN still creates CUSTOMER", r.status === 201 && r.data?.data?.role === "CUSTOMER", r);

console.log("\nLogin");
r = await request("POST", "/api/auth/login", { body: { email, password: "WrongPass123" }, jar });
expect("wrong password returns 401", r.status === 401, r);

r = await request("GET", "/api/auth/me", { jar });
expect("me without cookie returns 401", r.status === 401, r);

r = await request("POST", "/api/auth/login", { body: { email, password }, jar });
expect("login returns 200", r.status === 200, r);
expect("access_token cookie is set", Boolean(jar.get("access_token")));
expect("refresh_token cookie is set", Boolean(jar.get("refresh_token")));
expect("login response has no password", r.data?.data && !("password" in r.data.data), r.data);

console.log("\nMe");
r = await request("GET", "/api/auth/me", { jar });
expect("me with cookie returns 200", r.status === 200, r);
expect("me returns the same email", r.data?.data?.email === email, r.data);

console.log("\nRefresh and rotation");
const oldRefresh = jar.get("refresh_token")!;
r = await request("POST", "/api/auth/refresh", { jar });
expect("refresh returns 200", r.status === 200, r);
const newRefresh = jar.get("refresh_token");
expect("refresh token is rotated", Boolean(newRefresh) && newRefresh !== oldRefresh);

const staleJar = new CookieJar();
staleJar.set("refresh_token", oldRefresh);
r = await request("POST", "/api/auth/refresh", { jar: staleJar });
expect("reusing the old refresh token returns 401", r.status === 401, r);

r = await request("POST", "/api/auth/refresh", { jar });
expect("reuse revokes every session of the user", r.status === 401, r);

console.log("\nLogout");
r = await request("POST", "/api/auth/login", { body: { email, password }, jar });
expect("login again returns 200", r.status === 200, r);

const beforeLogout = jar.get("refresh_token")!;
r = await request("POST", "/api/auth/logout", { jar });
expect("logout returns 204", r.status === 204, r);
expect("cookies are cleared", !jar.get("access_token") && !jar.get("refresh_token"));

const loggedOutJar = new CookieJar();
loggedOutJar.set("refresh_token", beforeLogout);
r = await request("POST", "/api/auth/refresh", { jar: loggedOutJar });
expect("refresh after logout returns 401", r.status === 401, r);

console.log("\nRate limit");
let limited = false;
for (let i = 0; i < 6; i++) {
    r = await request("POST", "/api/auth/login", { body: { email, password: "WrongPass123" } });
    if (r.status === 429) {
        limited = true;
        break;
    }
}
expect("login is rate limited with 429", limited, r);

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exitCode = failed > 0 ? 1 : 0;