const nodemailer = require("nodemailer");

// Create a transporter using Ethereal test credentials.
// For production, replace with your actual SMTP server details.
const transporter = nodemailer.createTransport({
    host: "sandbox.smtp.mailtrap.io",
    port: 2525,
    auth: {
        user: "fe2ec1ff167750",
        pass: "5561f3f3a0d5bd"
    }
});
//http://localhost:3000/api/v1/auth/resetpassword/a87edf6812f235e997c7b751422e6b2f5cd95aa994c55ebeeb931ca67214d645

// Send an email using async/await;
module.exports = {
    sendMail: async function (to, subject, textContent, htmlContent) {
        const info = await transporter.sendMail({
            from: 'admin@hehehe.com',
            to: to,
            subject: subject,
            text: textContent,
            html: htmlContent,
        });
    },
    sendWelcomeMail: async function (to, username, password) {
        const subject = "Tài khoản của bạn đã được tạo";
        const textContent = `Xin chào ${username},\n\nTài khoản của bạn đã được tạo thành công.\n\nUsername: ${username}\nPassword: ${password}\n\nVui lòng đăng nhập và đổi password ngay sau khi đăng nhập.`;
        const htmlContent = `
            <h2>Xin chào ${username},</h2>
            <p>Tài khoản của bạn đã được tạo thành công.</p>
            <table style="border-collapse: collapse; margin-top: 15px;">
                <tr>
                    <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">Username</td>
                    <td style="padding: 8px; border: 1px solid #ddd;">${username}</td>
                </tr>
                <tr>
                    <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">Password</td>
                    <td style="padding: 8px; border: 1px solid #ddd; font-family: monospace;">${password}</td>
                </tr>
            </table>
            <p style="margin-top: 15px; color: #e74c3c;">Vui lòng đăng nhập và đổi password ngay sau khi đăng nhập.</p>
        `;
        const info = await transporter.sendMail({
            from: 'admin@hehehe.com',
            to: to,
            subject: subject,
            text: textContent,
            html: htmlContent,
        });
        return info;
    }
}