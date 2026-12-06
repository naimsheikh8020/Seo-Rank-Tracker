import jwt from "jsonwebtoken";

export default function authMiddleware(req, res, next) {
    try {
        const accessToken = req.cookies?.accessToken;

        if (!accessToken) {
            return res.status(401).json({
                success: false,
                message: "Authentication required. Please log in.",
            });
        }

        const decoded = jwt.verify(
            accessToken,
            process.env.JWT_ACCESS_SECRET
        );

        const userId =
            decoded.userId ||
            decoded.id ||
            decoded._id ||
            decoded.sub;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Invalid access token.",
            });
        }

        req.userId = userId;

        next();
    } catch (error) {
        return res.status(401).json({
            success: false,
            message:
                error.name === "TokenExpiredError"
                    ? "Access token expired."
                    : "Invalid access token.",
        });
    }
}