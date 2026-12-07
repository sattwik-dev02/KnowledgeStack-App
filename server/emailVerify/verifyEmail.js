import nodemailer from "nodemailer";
import dotenv from "dotenv/config"

export const verifyEmail = async (token, email) => {
    const transport = nodemailer.createTransport({
        service: "gmail",
        auth: {
            user: process.env.mailUser,
            pass: process.env.mailPass
        }
    });
    const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
    const verificationLink = `${clientUrl}/auth/verify/${token}`;

    const mailConfiguration = {
        from: process.env.mailUser,
        to: email,
        subject: "For user verification purpose, Verify within 5 mins.",
        text: `To verify your KnowledgeStack account, just click on this link: \n${verificationLink}`
    };

    transport.sendMail(mailConfiguration, function (error, info) {
        if (error) {
            console.error(error);
            console.log("Email cannot be sent!");
        }
        console.log("Email sent successfully!");
        // console.log(info);
    })
}