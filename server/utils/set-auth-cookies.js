const setAuthCookies = (res, { accessToken, refreshToken }) => {
  const isProduction = process.env.NODE_ENV === "production";
  const sameSite = isProduction ? "none" : "lax";

  const refreshDays = Number(
    process.env.REFRESH_TOKEN_EXPIRES_DAYS || 7
  );

  res.cookie("accessToken", accessToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite,
    path: "/",
    maxAge: Number(
      process.env.ACCESS_TOKEN_COOKIE_MAX_AGE || 15 * 60 * 1000
    ),
  });

  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite,
    path: "/api/auth",
    maxAge: refreshDays * 24 * 60 * 60 * 1000,
  });
};

export default setAuthCookies;