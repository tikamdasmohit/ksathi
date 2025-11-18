/* eslint-disable @typescript-eslint/no-explicit-any */
import crypto from "crypto";
import User from "@/models/userModel";
import nodemailer from "nodemailer";
import bcryptjs from "bcryptjs";

interface SendEmailParams {
  email: string;
  emailType: "VERIFY" | "RESET";
  userId: string;
}

export const sendEmail = async ({ email, emailType, userId }: SendEmailParams) => {
  try {
    // STEP 1: generate plain token
    const plainToken = crypto.randomBytes(32).toString("hex");

    // STEP 2: hash token for DB
    const hashedToken = await bcryptjs.hash(plainToken, 10);

    // SAVE TOKEN IN DATABASE
    if (emailType === "VERIFY") {
      await User.findByIdAndUpdate(userId, {
        verifyToken: hashedToken,
        verifyTokenExpiry: Date.now() + 3600000,
      });
    }

    if (emailType === "RESET") {
      await User.findByIdAndUpdate(userId, {
        forgetPasswordToken: hashedToken,
        forgetPasswordTokenExpiry: Date.now() + 3600000,
      });
    }

    // STEP 3: Email send setup
    const transport = nodemailer.createTransport({
      host: "sandbox.smtp.mailtrap.io",
      port: 2525,
      auth: {
        user: "c89a460572a9a2",
        pass: "a0a66a60226a04"
      }
    });

    // **IMPORTANT — EMAIL ME PLAIN TOKEN BHEJO**
    const mailOptions = {
      from: "noreply@example.com",
      to: email,
      subject: emailType === "VERIFY" ? "Verify Email" : "Reset Password",
      html: `<p>Click <a href="${process.env.DOMAIN}/verifyemail?token=${hashedToken}">here</a> to ${emailType == "VERIFY" ? "verify your email" : "reset your password"} or copy and paste the link below in your browser. <br> ${process.env.DOMAIN}/verifyemail?token=${hashedToken} </p>`,
    };

    const mailResponse = await transport.sendMail(mailOptions);
    return mailResponse

  } catch (error: any) {
    throw new Error(error.message);
  }
};

