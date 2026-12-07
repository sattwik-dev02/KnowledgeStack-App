import multer from "multer";
import path from "node:path";

// Allowed image formats
const allowedMimeTypes = {
    ".jpg": ["image/jpeg"],
    ".jpeg": ["image/jpeg"],
    ".png": ["image/png"],
    ".webp": ["image/webp"]
};

// Validate uploaded profile picture
const fileFilter = (req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const allowedTypes = allowedMimeTypes[extension];
    const mimeType = file.mimetype.toLowerCase();

    if (!allowedTypes || !allowedTypes.includes(mimeType)) {
        const error = new Error(
            "Unsupported image format. Upload JPG, PNG or WEBP."
        );
        error.statusCode = 400;

        return callback(error);
    }

    callback(null, true);
};

// Configure Multer
export const uploadAvatar = multer({
    // Temporarily store image in memory
    storage: multer.memoryStorage(),
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024, // 5 MB
        files: 1
    }
});