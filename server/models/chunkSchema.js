import mongoose from "mongoose";

const chunkSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    documentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Document",
        required: true
    },

    content: {
        type: String,
        required: true
    },

    embedding: {
        type: [Number],
        required: true
    },

    chunkIndex: {
        type: Number,
        required: true
    },

    pageStart: {
        type: Number,
        default: null
    },

    pageEnd: {
        type: Number,
        default: null
    }
}, { timestamps: true });

// Prevent duplicate chunk indexes within one document.
chunkSchema.index(
    { documentId: 1, chunkIndex: 1 },
    { unique: true }
);

const Chunk = mongoose.model("Chunk", chunkSchema);

export default Chunk;