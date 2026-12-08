import { describe, expect, it } from "vitest";
import { getAuthCallbackErrorMessage, sanitizeRedirectPath } from "../oauth";

describe("sanitizeRedirectPath", () => {
  it("keeps valid relative app paths including query strings", () => {
    expect(sanitizeRedirectPath("/dashboard")).toBe("/dashboard");
    expect(sanitizeRedirectPath("/scan/123?tab=1")).toBe("/scan/123?tab=1");
  });

  it("falls back when path is null, undefined, or empty", () => {
    expect(sanitizeRedirectPath(null)).toBe("/dashboard");
    expect(sanitizeRedirectPath(undefined)).toBe("/dashboard");
    expect(sanitizeRedirectPath("")).toBe("/dashboard");
    expect(sanitizeRedirectPath("", "/profile")).toBe("/profile");
  });

  it("rejects open-redirect and header-injection attempts", () => {
    expect(sanitizeRedirectPath("//evil.com")).toBe("/dashboard");
    expect(sanitizeRedirectPath("https://evil.com")).toBe("/dashboard");
    expect(sanitizeRedirectPath("/\\evil.com")).toBe("/dashboard");
    expect(sanitizeRedirectPath("/dashboard\r\nSet-Cookie: x")).toBe(
      "/dashboard"
    );
  });
});

describe("getAuthCallbackErrorMessage", () => {
  it("maps known OAuth callback error codes to friendly messages", () => {
    expect(getAuthCallbackErrorMessage("oauth_cancelled")).toBe(
      "Google sign-in was cancelled. You can try again or use your email and password."
    );
    expect(getAuthCallbackErrorMessage("auth_callback_failed")).toBe(
      "We couldn't complete Google sign-in. Please try again."
    );
  });

  it("maps unknown non-empty error codes to a generic message", () => {
    expect(getAuthCallbackErrorMessage("server_error")).toBe(
      "We couldn't sign you in. Please try again."
    );
  });

  it("returns null for null, undefined, or empty string", () => {
    expect(getAuthCallbackErrorMessage(null)).toBeNull();
    expect(getAuthCallbackErrorMessage(undefined)).toBeNull();
    expect(getAuthCallbackErrorMessage("")).toBeNull();
  });
});
