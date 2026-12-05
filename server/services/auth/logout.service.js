import logoutService from "../../services/auth/logout.service.js";

const cookieBaseOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
};

const logoutController = async (req, res, next) => {
  try {
    await logoutService(req.cookies.refreshToken);
  } catch (error) {
    // Log but don't fail — the user still wants to be logged out.
    console.error("Logout service error:", error);
  }

  res.clearCookie("accessToken", {
    ...cookieBaseOptions,
    path: "/",
  });

  res.clearCookie("refreshToken", {
    ...cookieBaseOptions,
    path: "/api/auth",
  });

  return res.status(200).json({
    success: true,
    message: "Logout successful",
  });
};

export default logoutController;