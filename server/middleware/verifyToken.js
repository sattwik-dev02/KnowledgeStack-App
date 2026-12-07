import jwt from "jsonwebtoken";
import User from "../models/userSchema.js";

export const verifyToken = async (req, res) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith("Bearer")) {
            return res.status(401).json({
                success: false,
                message: "Token authorization invalid or not found!"
            });
        }
        else {
            const token = authHeader.split(" ")[1];
            jwt.verify(token, process.env.JWT_SECRET_KEY, async (error, decoded) => {
                if (error) {
                    if (error.message === "jwt expired") { // for ExpiredTokenError
                        return res.status(401).json({
                            success: false,
                            message: "Token expired!"
                        })
                    }
                    return res.status(401).json({
                        success: false,
                        message: "Token invalid or expired!"
                    })
                }
                else {
                    const { id } = decoded;
                    const user = await User.findById(id);
                    if (!user) {
                        return res.status(401).json({
                            success: false,
                            message: "User not found!"
                        })
                    }
                    else {
                        user.token = null;
                        user.isVerified = true;
                        await user.save();
                        return res.status(200).json({
                            success: true,
                            message: "User verified successfully!",
                            data: user
                        });
                    }
                }
            })
        }
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        })
    }
}