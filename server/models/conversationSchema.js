import mongoose from "mongoose";

const conversationSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    title: {
        type: String,
        default: "New Conversation",
        trim: true
    },

    documentIds: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Document"
        }
    ],

    lastMessageAt: {
        type: Date,
        default: Date.now
    }
},
    {
        timestamps: true
    }
);

// Retrieve a user's latest conversations efficiently.
conversationSchema.index({
    userId: 1,
    lastMessageAt: -1
});

const Conversation = mongoose.model("Conversation", conversationSchema);

export default Conversation;