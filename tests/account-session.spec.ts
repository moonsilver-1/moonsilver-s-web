import { expect, test } from "@playwright/test";
import { randomBytes } from "node:crypto";
import { signAuthSession, verifyAuthSession } from "../app/lib/auth-token";

test("account sessions require a signing key separate from blog content", () => {
  const names = ["AUTH_SESSION_SECRET", "CONTENT_SECRET"] as const;
  const previous = names.map(name => process.env[name]);
  const key = () => randomBytes(32).toString("hex");
  const account = { username: "reader-fixture", password: "", isAdmin: false, status: "approved" as const };
  try {
    process.env.CONTENT_SECRET = key();
    process.env.AUTH_SESSION_SECRET = key();
    const existing = signAuthSession(account);
    expect(verifyAuthSession(existing)?.username).toBe(account.username);
    process.env.AUTH_SESSION_SECRET = key();
    const current = signAuthSession(account);
    expect(verifyAuthSession(current)?.username).toBe(account.username);
    expect(verifyAuthSession(existing)).toBeNull();
    delete process.env.AUTH_SESSION_SECRET;
    expect(verifyAuthSession(current)).toBeNull();
    expect(() => signAuthSession(account)).toThrow("not configured");
    process.env.AUTH_SESSION_SECRET = process.env.CONTENT_SECRET;
    expect(() => signAuthSession(account)).toThrow("not configured");
  } finally {
    names.forEach((name, i) => {
      if (previous[i] === undefined) delete process.env[name];
      else process.env[name] = previous[i];
    });
  }
});
