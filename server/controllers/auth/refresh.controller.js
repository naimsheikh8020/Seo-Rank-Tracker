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
    next(error);
  }
};

export default refreshController;