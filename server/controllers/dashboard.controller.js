
import { getDashboardService } from "../services/dashboard.service.js";

export const getDashboard = async (req, res) => {
  try {
    const dashboard = await getDashboardService(req.userId);

    res.status(200).json({
      success: true,
      dashboard,
    });
  } catch (error) {
    console.error("Dashboard error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to fetch dashboard data",
    });
  }
};
