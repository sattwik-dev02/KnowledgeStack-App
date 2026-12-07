import mongoose from "mongoose";

const sourceSchema = new mongoose.Schema({
    documentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Document"
    },

    chunkId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Chunk"
    },

    fileName: {
        type: String
    },

    pageStart: {
        type: Number,
        default: null
    },

    pageEnd: {
        type: Number,
        default: null
    },

    snippet: {
        type: String
    }
},
    {
        _id: false
    }
);

const messageSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    conversationId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Conversation",
        required: true
    },

    role: {
        type: String,
        enum: ["user", "assistant"],
        required: true
    },

    content: {
        type: String,
        required: true,
        trim: true
    },

    sources: {
        type: [sourceSchema],
        default: []
    },

    // Records which documents were searched for this answer.
    retrievalDocumentIds: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "Document"
    }]
},
    {
        timestamps: true
    }
);

// Retrieve messages belonging to a conversation in order.
messageSchema.index({
    userId: 1,
    conversationId: 1,
    createdAt: -1,
    _id: -1
});

const Message = mongoose.model("Message", messageSchema);

export default Message;