import loginService from "../../services/auth/login.service.js";
import setAuthCookies from "../../utils/set-auth-cookies.js";

const loginController = async (req, res, next) => {
  try {
    const result = await loginService(req.validatedBody);

    setAuthCookies(res, result.tokens);

    return res.status(200).json({
      success: true,
      message: "Login successful",
      data: {
        user: result.user,
      },
    });
  } catch (error) {
    next(error);
  }
};

export default loginController;