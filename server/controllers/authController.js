import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import User from '../models/userSchema.js';
import { verifyEmail } from '../emailVerify/verifyEmail.js';
import Session from '../models/sessionSchema.js';
import path from "node:path";
import { randomUUID } from "node:crypto";
import { supabase, AVATAR_BUCKET } from "../config/supabase.js";

// Function to generate JWT token
const generateToken = async (id, expIn = null) => {
    return jwt.sign({ id }, process.env.JWT_SECRET_KEY, {
        expiresIn: expIn ?? "7d"
    });
}

// Generate public URL for a profile picture
const getProfileImageUrl = (imagePath) => {
    if (!imagePath) {
        return null;
    }
    // Support previously stored direct URLs
    if (imagePath.startsWith("http://") ||
        imagePath.startsWith("https://")) {
        return imagePath;
    }
    const { data } = supabase
        .storage
        .from(AVATAR_BUCKET)
        .getPublicUrl(imagePath);

    return data.publicUrl;
};

// Register new user, /api/auth/register
export const register = async (req, res) => {
    try {
        const { userName, email, password } = req.body;
        const userExists = await User.findOne({ email });

        if (userExists) {
            return res.status(400).json({
                success: false,
                message: "Email already registered."
            });
        }

        // Create user
        const saltRounds = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, saltRounds);
        const user = await User.create({ userName, email, password: hashedPassword });

        const token = await generateToken(user._id, "10m");
        await verifyEmail(token, email);
        user.token = token;
        await user.save();
        return res.status(201).json({
            success: true,
            message: "User Registered Successfully.",
            data: user
        })
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        })
    }
}

// Login user, at /api/auth/login
export const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Check for user
        const user = await User.findOne({ email: email }).select('+password');
        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized or email not registered."
            });
        } else {
            const comparedPassword = await bcrypt.compare(password, user.password);
            if (!comparedPassword) {
                return res.status(401).json({
                    success: false,
                    message: "Invalid login credentials"
                });
            }
            else if (comparedPassword && user.isVerified === true) {
                // Creates new and deletes previous session
                await Session.findOneAndDelete({ userId: user._id });
                await Session.create({ userId: user._id });

                const accessToken = await generateToken(user._id, "10d");
                const refreshToken = await generateToken(user._id, "30d");
                user.isLoggedIn = true;
                await user.save();
                return res.status(200).json({
                    success: true,
                    message: "User logged in successfully",
                    accessToken: accessToken,
                    refreshToken: refreshToken,
                    user: {
                        id: user._id,
                        userName: user.userName,
                        email: user.email,
                        profileImage: getProfileImageUrl(user.profileImage)
                    }
                });
            } else {
                return res.status(403).json({
                    success: false,
                    message: "First verify yourself then login."
                })
            }
        }
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        })
    }
}

// Logout user, DELETE /api/auth/logout
export const logout = async (req, res) => {
    try {
        const existing = await Session.findOne({ userId: req.userId });
        const user = await User.findById({ _id: req.userId });
        if (existing) {
            await Session.findOneAndDelete({ userId: req.userId });
            user.isLoggedIn = false;
            await user.save();
            return res.status(200).json({
                success: true,
                message: "Loggedout Successfully."
            })
        } else {
            return res.status(404).json({
                success: false,
                message: "User has no active session"
            })
        }
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
}

// Get user profile, GET /api/auth/profile
export const getProfile = async (req, res) => {
    try {
        const user = await User.findById({ _id: req.userId });

        return res.status(200).json({
            success: true,
            data: {
                id: user._id,
                userName: user.userName,
                email: user.email,
                profileImage: getProfileImageUrl(user.profileImage),
                createdAt: user.createdAt,
                updatedAt: user.updatedAt,
            },
            message: "Profile fetched successfully"
        })
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
}

// Upload or update profile picture
// PUT /api/auth/profile/image
export const uploadProfileImage = async (req, res) => {
    if (!req.file) {
        return res.status(400).json({
            success: false,
            message: "Please upload a profile picture."
        });
    }

    let uploadedStoragePath = null;
    let profileSaved = false;

    try {
        // STEP 1: Find logged-in user
        const user = await User.findById(req.userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        // STEP 2: Generate unique storage path
        const extension = path.extname(req.file.originalname).toLowerCase();
        const baseName = path.basename(req.file.originalname, path.extname(req.file.originalname)) // strips any directory parts
            .replace(/[^a-zA-Z0-9._-]/g, '_')   // keep only safe characters
        const fileName = `${baseName}-${randomUUID().slice(0, 8)}${extension}`;
        const storagePath = `users/${req.userId}/avatars/${fileName}`;

        // STEP 3: Upload image to Supabase
        const { data, error } = await supabase
            .storage
            .from(AVATAR_BUCKET)
            .upload(
                storagePath,
                req.file.buffer,
                {
                    contentType: req.file.mimetype,
                    cacheControl: "3600",
                    upsert: false
                }
            );

        if (error) {
            throw error;
        }

        uploadedStoragePath = data.path;

        // STEP 4: Save new image path in MongoDB
        const oldProfileImage = user.profileImage;

        user.profileImage = uploadedStoragePath;
        await user.save();
        profileSaved = true;

        // STEP 5: Delete previous profile picture
        // Skip old external URLs from a previous implementation.
        // Only delete paths belonging to Supabase Storage.
        if (
            oldProfileImage &&
            !oldProfileImage.startsWith("http://") &&
            !oldProfileImage.startsWith("https://")
        ) {
            const { error: deleteError } = await supabase
                .storage
                .from(AVATAR_BUCKET)
                .remove([oldProfileImage]);

            if (deleteError) {
                console.error(
                    "Failed to delete previous profile picture:",
                    deleteError
                );
            }
        }

        // STEP 6: Generate public image URL
        const profileImageUrl = getProfileImageUrl(uploadedStoragePath);

        // STEP 7: Send response
        return res.status(200).json({
            success: true,
            message: "Profile picture updated successfully.",
            data: {
                id: user._id,
                userName: user.userName,
                email: user.email,
                profileImage: profileImageUrl
            }
        });
    } catch (error) {
        console.error("Profile picture upload failed:", error);

        // Cleanup new image if MongoDB update failed
        if (uploadedStoragePath && !profileSaved) {
            try {
                const { error: cleanupError } = await supabase
                    .storage
                    .from(AVATAR_BUCKET)
                    .remove([uploadedStoragePath]);

                if (cleanupError) {
                    console.error(
                        "Failed to clean up uploaded image:",
                        cleanupError
                    );
                }
            } catch (cleanupError) {
                console.error(
                    "Profile image cleanup error:",
                    cleanupError
                );
            }
        }

        return res.status(500).json({
            success: false,
            message: error.message || "Failed to upload profile picture."
        });
    }
};

// Update user profile, PUT /api/auth/profile
export const updateProfile = async (req, res) => {
    try {
        const { userName, email } = req.body;

        const user = await User.findById({ _id: req.userId });

        if (userName) user.userName = userName;
        if (email) user.email = email;

        await user.save();

        return res.status(200).json({
            success: true,
            data: user,
            profileImage: getProfileImageUrl(user.profileImage),
            message: "Profile updated successfully"
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
}

// Change password, POST /api/auth/change-password
export const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                success: false,
                error: "Please provide current and new password"
            });
        }

        const user = await User.findById(req.userId).select("+password");

        // Check current password
        const comparedPassword = await bcrypt.compare(currentPassword, user.password);

        if (!comparedPassword) {
            return res.status(401).json({
                success: false,
                error: "Current password is incorrect"
            });
        } else {
            // Update password
            const saltRounds = await bcrypt.genSalt(10);
            const hashedCurrentPassword = await bcrypt.hash(newPassword, saltRounds);
            user.password = hashedCurrentPassword;
            await user.save();

            return res.status(200).json({
                success: true,
                message: "Password changed successfully!"
            });
        }

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        })
    }
}
