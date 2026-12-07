import { BrevoClient } from "@getbrevo/brevo";
import "dotenv/config";

// Initialize Brevo client
const getBrevoClient = () => {
    if (!process.env.BREVO_API_KEY) {
        throw new Error("BREVO_API_KEY is not configured!");
    }

    return new BrevoClient({ apiKey: process.env.BREVO_API_KEY, timeoutInSeconds: 20, maxRetries: 2 });
};

export const verifyEmail = async (token, email) => {
    try {
        const brevo = getBrevoClient();

        const clientUrl = (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/$/, "");

        // Generate verification URL
        const verificationLink = `${clientUrl}/auth/verify/${encodeURIComponent(token)}`;

        // Sender configuration
        const senderEmail = process.env.BREVO_SENDER_EMAIL;

        if (!senderEmail) {
            throw new Error("BREVO_SENDER_EMAIL is not configured!");
        }

        // Send verification email
        const response = await brevo.transactionalEmails.sendTransacEmail({
            sender: {
                name: process.env.BREVO_SENDER_NAME || "KnowledgeStack",
                email: senderEmail
            },
            to: [{ email: email }],
            subject: "Verify your KnowledgeStack account",
            textContent: `
                Welcome to KnowledgeStack!
                To verify your account, click the link below:
                ${verificationLink}

                This verification link expires in 10 minutes.

                If you did not create this account, please ignore this email.
            `,
            htmlContent: `
                <html>
                    <body>
                        <h2>Welcome to KnowledgeStack!</h2>
                        <p>Thank you for registering. Please click the button below to verify your email.</p>
                        <a href="${verificationLink}" style="display: inline-block; padding: 12px 24px; background-color: #2563eb; color: white; text-decoration: none; border-radius: 6px;">Verify Email</a>
                        <p>This verification link expires in 10 minutes.</p>
                        <p>If you did not create this account, please ignore this email.</p>
                    </body>
                </html>
            `
        });

        console.log("Verification email sent successfully!");
        console.log("Brevo Message ID:", response.messageId);

        return { success: true, messageId: response.messageId };

    } catch (error) {
        console.error("Verification email sending failed:", error);

        throw error;
    }
};