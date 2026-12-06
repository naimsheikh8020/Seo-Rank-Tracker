
import { toggleTrackingService } from "../../services/rank-tracker/toggle-tracking.service.js";

export const toggleTracking = async (req, res) => {
  try {
    const tracking = await toggleTrackingService(
      req.userId,
      req.params.id
    );

    if (!tracking) {
      return res.status(404).json({
        success: false,
        message: "Keyword tracking not found",
      });
    }

    return res.status(200).json({
      success: true,
      tracking,
    });
  } catch (error) {
    console.error("Toggle tracking error:", error);

    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid keyword tracking ID",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
