export const CSRF_COOKIE_MAX_AGE_MS = 24 * 60 * 60 * 1000;

const getCookieOptions = (path = "/") => {
  const requiresCrossSiteCookies =
    process.env.NODE_ENV === "production" ||
    Boolean(
      process.env.FRONTEND_URL &&
        new URL(process.env.FRONTEND_URL).protocol === "https:"
    );

  return {
    httpOnly: true,
    secure: requiresCrossSiteCookies,
    sameSite: requiresCrossSiteCookies ? "none" : "lax",
    path,
  };
};

export default getCookieOptions;
