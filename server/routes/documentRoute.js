import express from "express";
import { hasToken } from "../middleware/authMiddleware.js";
import { upload } from "../config/documentMulter.js";
import { deleteDocument, getDocument, getDocumentFileUrl, getDocuments, uploadDocument } from "../controllers/documentController.js";

const documentRoute = express.Router();

// All routes are protected
documentRoute.use(hasToken);

documentRoute.post('/upload', upload.single('file'), uploadDocument);
documentRoute.get('/', getDocuments);
documentRoute.get('/:documentId', getDocument);
documentRoute.get("/:documentId/file-url", getDocumentFileUrl);
documentRoute.delete('/:documentId', deleteDocument);

export default documentRoute;