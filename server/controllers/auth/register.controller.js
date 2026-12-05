import registerService from "../../services/auth/register.service.js";
import setAuthCookies from "../../utils/set-auth-cookies.js";

const registerController = async (req, res, next) => {
  try {
    const result = await registerService(req.validatedBody);

    setAuthCookies(res, result.tokens);

    return res.status(201).json({
      success: true,
      message: "Registration successful",
      data: {
        user: result.user,
      },
    });
  } catch (error) {
    next(error);
  }
};

export default registerController;