import jwt from "jsonwebtoken";
import User from "../models/userSchema.js";

export const hasToken = async (req, res, next) => {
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
                // console.log("decoded:", decoded);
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
                    req.userId = id;
                    next();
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