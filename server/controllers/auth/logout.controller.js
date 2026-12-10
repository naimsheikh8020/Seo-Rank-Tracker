
import logoutService from "../../services/auth/logout.service.js";
import getCookieOptions from "../../utils/cookie-options.js";

const logoutController = async (req, res, next) => {
  try {
    await logoutService(req.cookies?.refreshToken);

    res.clearCookie("accessToken", {
      ...getCookieOptions(),
    });

    res.clearCookie("refreshToken", {
      ...getCookieOptions("/api/auth"),
    });

    return res.status(200).json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error) {
    next(error);
  }
};

export default logoutController;
