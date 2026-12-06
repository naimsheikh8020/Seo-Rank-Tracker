
import forgotPasswordService from "../../services/auth/forgot-password.service.js";

const forgotPasswordController = async (req, res, next) => {
  try {
    await forgotPasswordService(req.validatedBody);

    return res.status(200).json({
      success: true,
      message:
        "If an account exists, a password reset email will be sent.",
    });
  } catch (error) {
    next(error);
  }
};

export default forgotPasswordController;
