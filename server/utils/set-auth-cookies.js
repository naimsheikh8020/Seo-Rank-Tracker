import getCookieOptions from "./cookie-options.js";

const setAuthCookies = (res, { accessToken, refreshToken }) => {
  const refreshDays = Number(
    process.env.REFRESH_TOKEN_EXPIRES_DAYS || 7
  );

  res.cookie("accessToken", accessToken, {
    ...getCookieOptions(),
    maxAge: Number(
      process.env.ACCESS_TOKEN_COOKIE_MAX_AGE || 15 * 60 * 1000
    ),
  });

  res.cookie("refreshToken", refreshToken, {
    ...getCookieOptions("/api/auth"),
    maxAge: refreshDays * 24 * 60 * 60 * 1000,
  });
};

export default setAuthCookies;