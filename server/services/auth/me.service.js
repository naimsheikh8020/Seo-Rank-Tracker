import User from "../../models/user.model.js";

export default async function meService(userId) {
    const user = await User.findById(userId)
        .select("name email plan")
        .lean();

    if (!user) {
        const error = new Error("User not found.");
        error.statusCode = 401;
        throw error;
    }

    return {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        plan: user.plan,
    };
}