import refreshService from "../../services/auth/refresh.service.js";
import setAuthCookies from "../../utils/set-auth-cookies.js";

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
      const cookieOptions = {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      };

      res.clearCookie("accessToken", {
        ...cookieOptions,
        path: "/",
      });

      res.clearCookie("refreshToken", {
        ...cookieOptions,
        path: "/api/auth",
      });
    }

    next(error);
  }
};

export default refreshController;