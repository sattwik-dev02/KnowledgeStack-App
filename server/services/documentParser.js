import path from "node:path";

import { PDFParse } from "pdf-parse";
import mammoth from "mammoth";


// Normalize extracted text
export const normalizeText = (text) => {
    return String(text || "")
        .replace(/\r\n?/g, "\n")
        .replace(/\u0000/g, "")
        .replace(/[ \t]+\n/g, "\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
};


// Check PDF file signature
const isPDF = (buffer) => {
    const header = buffer.subarray(0, 1024);

    return header.includes(Buffer.from("%PDF-"));
};


// Check DOCX ZIP signature
const isDOCX = (buffer) => {
    return (
        buffer.length >= 4 &&
        buffer[0] === 0x50 &&
        buffer[1] === 0x4b
    );
};


// Extract PDF text page by page
const extractPDFText = async (buffer) => {
    if (!isPDF(buffer)) {
        throw new Error("The uploaded file is not a valid PDF.");
    }

    const parser = new PDFParse({
        data: buffer
    });

    try {
        const result = await parser.getText();

        // Preserve PDF page numbers
        const pages = (result.pages || []).map((page, index) => ({
            pageNumber: Number.isInteger(page.num)
                ? page.num
                : index + 1,

            text: normalizeText(page.text)
        }));

        // Fallback if page-level results are unavailable
        if (pages.length === 0 && result.text) {
            pages.push({
                pageNumber: null,
                text: normalizeText(result.text)
            });
        }

        const fullText = pages
            .map(page => page.text)
            .filter(Boolean)
            .join("\n\n");

        if (!fullText.trim()) {
            throw new Error(
                "No extractable text was found in this PDF. " +
                "It may be a scanned PDF. OCR is not supported yet."
            );
        }

        return {
            pages,
            fullText,
            pageCount: Number.isInteger(result.total)
                ? result.total
                : pages.length,
            format: "pdf"
        };

    } finally {
        // Release PDF parser resources
        await parser.destroy();
    }
};


// Extract DOCX text
const extractDOCXText = async (buffer) => {
    if (!isDOCX(buffer)) {
        throw new Error("The uploaded file is not a valid DOCX file.");
    }

    const result = await mammoth.extractRawText({
        buffer
    });

    const text = normalizeText(result.value);

    if (!text) {
        throw new Error("No extractable text was found in this DOCX file.");
    }

    return {
        pages: [
            {
                pageNumber: null,
                text
            }
        ],

        fullText: text,

        pageCount: null,

        format: "docx"
    };
};


// Extract TXT or Markdown text
const extractPlainText = (buffer, format) => {
    const text = normalizeText(
        buffer.toString("utf8")
    );

    if (!text) {
        throw new Error("The uploaded text file is empty.");
    }

    return {
        pages: [
            {
                pageNumber: null,
                text
            }
        ],

        fullText: text,

        pageCount: null,

        format
    };
};


// Main document extraction function
export const extractDocumentText = async ({
    buffer,
    originalName
}) => {
    if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
        throw new Error("Invalid or empty file buffer.");
    }

    if (!originalName || typeof originalName !== "string") {
        throw new Error("Original file name is required.");
    }

    const extension = path.extname(originalName).toLowerCase();

    switch (extension) {

        case ".pdf":
            return await extractPDFText(buffer);

        case ".docx":
            return await extractDOCXText(buffer);

        case ".txt":
            return extractPlainText(buffer, "txt");

        case ".md":
            return extractPlainText(buffer, "md");

        default:
            throw new Error(
                "Unsupported file format. Please upload PDF, DOCX, TXT or MD."
            );
    }
};