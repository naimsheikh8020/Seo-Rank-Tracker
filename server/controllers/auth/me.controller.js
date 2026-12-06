import meService from "../../services/auth/me.service.js";

export default async function meController(req, res, next) {
    try {
        const user = await meService(req.userId);

        return res.status(200).json({
            success: true,
            data: {
                user,
            },
        });
    } catch (error) {
        next(error);
    }
}