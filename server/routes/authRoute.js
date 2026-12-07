import express from "express";
import yup from 'yup';
import { hasToken } from '../middleware/authMiddleware.js';
import { changePassword, getProfile, login, logout, register, updateProfile, uploadProfileImage } from "../controllers/authController.js";
import { verifyToken } from "../middleware/verifyToken.js";
import { uploadAvatar } from "../config/avatarMulter.js";

const authRoute = express.Router();

export const userValidateSchema = yup.object({
    userName: yup
        .string()
        .trim()
        .min(3, "User-name must be atleast 3 characters")
        .required(),
    email: yup.string().email("The email is not valid one").required(),
    password: yup.string()
        .required('Please Enter your password')
        .trim()
        .min(6, 'Password must be at least 6 characters long')
});

export const validateUser = (schema) => async (req, res, next) => {
    try {
        await schema.validate(req.body);
        next();
    } catch (err) {
        return res.status(400).json({ message: err.message });
    }
};

export const loginValidateSchema = yup.object({
    email: yup.string().email("Please provide a valid email").required(),
    password: yup.string()
        .required('Password is required')
        .trim()
});

export const validateLogin = (schema) => async (req, res, next) => {
    try {
        await schema.validate(req.body);
        next();
    } catch (err) {
        return res.status(400).json({ message: err.message });
    }
};

// Public routes
authRoute.post('/register', validateUser(userValidateSchema), register);
authRoute.get('/verify', verifyToken);
authRoute.post('/login', validateLogin(loginValidateSchema), login);

// Protected routes
authRoute.delete('/logout', hasToken, logout);
authRoute.get('/profile', hasToken, getProfile);
authRoute.put("/profile/image", hasToken, uploadAvatar.single("image"), uploadProfileImage); // Upload or update profile picture
authRoute.put('/profile', hasToken, updateProfile);
authRoute.post('/change-password', hasToken, changePassword);

export default authRoute;