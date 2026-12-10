import assert from "node:assert/strict";
import test from "node:test";

import getCookieOptions, {
  CSRF_COOKIE_MAX_AGE_MS,
} from "../../utils/cookie-options.js";
import setAuthCookies from "../../utils/set-auth-cookies.js";

const originalNodeEnv = process.env.NODE_ENV;
process.env.NODE_ENV = "production";

const { doubleCsrfProtection, generateCsrfToken } = await import(
  "../../middleware/csrf.middleware.js"
);
const csrfSessionMiddleware = (
  await import("../../middleware/csrf-session.middleware.js")
).default;

if (originalNodeEnv === undefined) {
  delete process.env.NODE_ENV;
} else {
  process.env.NODE_ENV = originalNodeEnv;
}

const originalCsrfSecret = process.env.CSRF_SECRET;
process.env.CSRF_SECRET = "csrf-flow-test-secret";

const createResponse = () => {
  const cookies = new Map();
  return {
    cookies,
    cookie(name, value, options) {
      cookies.set(name, { value, options });
    },
  };
};

const createCsrfPair = () => {
  const request = { cookies: {}, method: "GET", headers: {} };
  const response = createResponse();

  csrfSessionMiddleware(request, response, () => {});
  const token = generateCsrfToken(request, response);

  return { request, response, token };
};

test("production cookies allow cross-site credentials without exposing tokens", () => {
  const previous = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";

  try {
    assert.deepEqual(getCookieOptions(), {
      httpOnly: true,
      secure: true,
      sameSite: "none",
      path: "/",
    });

    const { response } = createCsrfPair();
    for (const name of ["csrfSession", "csrfToken"]) {
      const cookie = response.cookies.get(name);
      assert.equal(cookie.options.httpOnly, true);
      assert.equal(cookie.options.secure, true);
      assert.equal(cookie.options.sameSite, "none");
      assert.equal(cookie.options.path, "/");
      assert.equal(cookie.options.maxAge, CSRF_COOKIE_MAX_AGE_MS);
      assert.equal("domain" in cookie.options, false);
    }

    const authResponse = createResponse();
    setAuthCookies(authResponse, {
      accessToken: "access",
      refreshToken: "refresh",
    });

    assert.deepEqual(
      {
        httpOnly: authResponse.cookies.get("accessToken").options.httpOnly,
        secure: authResponse.cookies.get("accessToken").options.secure,
        sameSite: authResponse.cookies.get("accessToken").options.sameSite,
        path: authResponse.cookies.get("accessToken").options.path,
      },
      {
        httpOnly: true,
        secure: true,
        sameSite: "none",
        path: "/",
      }
    );
    assert.equal(
      authResponse.cookies.get("refreshToken").options.path,
      "/api/auth"
    );
  } finally {
    if (previous === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previous;
  }
});

test("CSRF token is accepted only with its matching cookie and session", () => {
  const { request, token } = createCsrfPair();
  const protectedRequest = {
    method: "POST",
    cookies: {
      csrfSession: request.cookies.csrfSession,
      csrfToken: token,
    },
    headers: { "x-csrf-token": token },
  };
  let error;

  doubleCsrfProtection(protectedRequest, {}, (nextError) => {
    error = nextError;
  });
  assert.equal(error, undefined);

  protectedRequest.headers["x-csrf-token"] = "invalid";
  doubleCsrfProtection(protectedRequest, {}, (nextError) => {
    error = nextError;
  });
  assert.equal(error?.status, 403);
  assert.equal(error?.code, "EBADCSRFTOKEN");

  protectedRequest.headers["x-csrf-token"] = token;
  protectedRequest.cookies.csrfSession = "different-session";
  doubleCsrfProtection(protectedRequest, {}, (nextError) => {
    error = nextError;
  });
  assert.equal(error?.status, 403);

  delete protectedRequest.cookies.csrfSession;
  doubleCsrfProtection(protectedRequest, {}, (nextError) => {
    error = nextError;
  });
  assert.equal(error?.status, 403);
});

test("development cookies remain usable on localhost", () => {
  const previous = process.env.NODE_ENV;
  const previousFrontendUrl = process.env.FRONTEND_URL;
  process.env.NODE_ENV = "development";
  delete process.env.FRONTEND_URL;

  try {
    assert.deepEqual(getCookieOptions("/api/auth"), {
      httpOnly: true,
      secure: false,
      sameSite: "lax",
      path: "/api/auth",
    });
  } finally {
    if (previous === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previous;
    if (previousFrontendUrl === undefined) delete process.env.FRONTEND_URL;
    else process.env.FRONTEND_URL = previousFrontendUrl;
  }
});

test("HTTPS frontend uses cross-site cookies without production NODE_ENV", () => {
  const previous = process.env.NODE_ENV;
  const previousFrontendUrl = process.env.FRONTEND_URL;
  delete process.env.NODE_ENV;
  process.env.FRONTEND_URL = "https://rank-pilot.example";

  try {
    assert.deepEqual(getCookieOptions(), {
      httpOnly: true,
      secure: true,
      sameSite: "none",
      path: "/",
    });
  } finally {
    if (previous === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previous;
    if (previousFrontendUrl === undefined) delete process.env.FRONTEND_URL;
    else process.env.FRONTEND_URL = previousFrontendUrl;
  }
});

test.after(() => {
  if (originalCsrfSecret === undefined) delete process.env.CSRF_SECRET;
  else process.env.CSRF_SECRET = originalCsrfSecret;
});
