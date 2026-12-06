
import resetPasswordService from "../../services/auth/reset-password.service.js";

const resetPasswordController = async (req, res, next) => {
  try {
    await resetPasswordService(req.validatedBody);

    return res.status(200).json({
      success: true,
      message: "Password reset successful. Please log in again.",
    });
  } catch (error) {
    next(error);
  }
};

export default resetPasswordController;
