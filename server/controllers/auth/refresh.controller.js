import refreshService from "../../services/auth/refresh.service.js";
import setAuthCookies from "../../utils/set-auth-cookies.js";
import getCookieOptions from "../../utils/cookie-options.js";

const refreshController = async (req, res, next) => {
  try {
    const tokens = await refreshService(req.cookies.refreshToken);

    setAuthCookies(res, tokens);

    return res.status(200).json({
      success: true,
      message: "Token refreshed successfully",
    });
  } catch (error) {
    if (error?.statusCode === 401) {
      res.clearCookie("accessToken", {
        ...getCookieOptions(),
      });

      res.clearCookie("refreshToken", {
        ...getCookieOptions("/api/auth"),
      });
    }

    next(error);
  }
};

export default refreshController;