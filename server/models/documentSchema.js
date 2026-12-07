import mongoose from "mongoose";

// Summary sub-schema
const summarySchema = new mongoose.Schema({
    title: {
        type: String,
        default: "Document Summary"
    },
    overview: {
        type: String,
        default: ""
    },
    keyPoints: {
        type: [String],
        default: []
    },
    importantTerms: {
        type: [
            {
                term: {
                    type: String,
                    required: true
                },
                definition: {
                    type: String,
                    required: true
                }
            }
        ],
        default: []
    },
    takeaways: {
        type: [String],
        default: []
    },
    generatedAt: {
        type: Date,
        default: Date.now
    }
}, { _id: false });

const documentSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    originalName: {
        type: String,
        required: [true, "Please provide a document title"],
        trim: true
    },
    mimeType: {
        type: String,
        required: true
    },
    filePath: {
        type: String,
        required: true
    },
    fileSize: {
        type: Number,
        required: true
    },
    pageCount: {
        type: Number,
        default: null
    },
    chunkCount: {
        type: Number,
        default: 0
    },
    uploadDate: {
        type: Date,
        default: Date.now
    },
    lastAccessed: {
        type: Date,
        default: Date.now
    },
    status: {
        type: String,
        enum: ["processing", "ready", "failed"],
        default: "processing"
    },
    errorMessage: {
        type: String,
        default: null
    },
    // Store generated document summary
    summary: {
        type: summarySchema,
        default: null
    }
}, { timestamps: true });

documentSchema.index({ userId: 1, uploadDate: -1 });

const Document = mongoose.model("Document", documentSchema);

export default Document;