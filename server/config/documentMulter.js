import multer from "multer";
import path from "node:path";

// Allowed document formats
const allowedMimeTypes = {
    ".pdf": [
        "application/pdf",
        "application/octet-stream"
    ],

    ".docx": [
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/zip",
        "application/octet-stream"
    ],

    ".txt": [
        "text/plain",
        "application/octet-stream"
    ],

    ".md": [
        "text/markdown",
        "text/x-markdown",
        "text/plain",
        "application/octet-stream"
    ]
};

// File validation
const fileFilter = (req, file, callback) => {

    const extension = path.extname(file.originalname).toLowerCase();

    const allowedTypes = allowedMimeTypes[extension];

    const mimeType = file.mimetype.toLowerCase();

    if (!allowedTypes || !allowedTypes.includes(mimeType)) {

        const error = new Error(
            "Unsupported file format. Upload PDF, DOCX, TXT or MD."
        );

        error.statusCode = 400;

        return callback(error);
    }

    callback(null, true);
};

// Configure Multer
export const upload = multer({

    // Store uploaded files temporarily in memory
    storage: multer.memoryStorage(),

    fileFilter,

    limits: {
        fileSize:
            Number(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024,

        files: 1
    }
});