export const CSRF_COOKIE_MAX_AGE_MS = 24 * 60 * 60 * 1000;

const getCookieOptions = (path = "/") => {
  const isProduction = process.env.NODE_ENV === "production";

  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    path,
  };
};

export default getCookieOptions;
