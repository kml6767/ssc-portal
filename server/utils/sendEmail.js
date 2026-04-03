const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

/**
 * Send an HTML email
 * @param {string} to - Recipient email
 * @param {string} subject - Email subject
 * @param {string} html - HTML body content
 */
const sendEmail = async (to, subject, html) => {
  const mailOptions = {
    from: `"Starparth Portal" <${process.env.EMAIL_USER}>`,
    to,
    subject,
    html,
  };
  await transporter.sendMail(mailOptions);
};

// ── Email Templates ──────────────────────────────────────────────────────────

const otpEmailHtml = (otp) => `
<div style="font-family:Arial,sans-serif;max-width:500px;margin:auto;border:1px solid #ddd;border-radius:8px;overflow:hidden;">
  <div style="background:#1A2744;color:#fff;padding:20px;text-align:center;">
    <h2 style="margin:0;">Starparth Technologies Pvt. Ltd.</h2>
  </div>
  <div style="padding:24px;">
    <h3 style="color:#1A2744;">Email Verification OTP</h3>
    <p>Use the OTP below to verify your email. It is valid for <strong>10 minutes</strong>.</p>
    <div style="letter-spacing:8px;font-size:32px;font-weight:bold;color:#E8A020;text-align:center;padding:16px;background:#f5f5f5;border-radius:6px;">
      ${otp}
    </div>
    <p style="color:#888;font-size:12px;margin-top:16px;">Do not share this OTP with anyone.</p>
  </div>
</div>
`;

const welcomeEmailHtml = (name, registrationId, portalType) => `
<div style="font-family:Arial,sans-serif;max-width:500px;margin:auto;border:1px solid #ddd;border-radius:8px;overflow:hidden;">
  <div style="background:#1A2744;color:#fff;padding:20px;text-align:center;">
    <h2 style="margin:0;">Starparth Technologies Pvt. Ltd.</h2>
  </div>
  <div style="padding:24px;">
    <h3 style="color:#1A2744;">Registration Successful!</h3>
    <p>Dear <strong>${name}</strong>,</p>
    <p>Your <strong>${portalType}</strong> registration has been successfully completed.</p>
    ${portalType === 'Internship' ? `
    <p style="color:#666;margin-top:16px;">You can now login to the portal using your registered Email or Mobile number.</p>
    ` : `
    <p>Your Registration ID is:</p>
    <div style="font-size:22px;font-weight:bold;color:#1A2744;text-align:center;padding:12px;background:#f0f4ff;border-radius:6px;">
      ${registrationId}
    </div>
    <p style="color:#666;margin-top:16px;">Please save this ID. You will need it to login to the portal.</p>
    `}
  </div>
</div>
`;

const passwordResetEmailHtml = (otp) => `
<div style="font-family:Arial,sans-serif;max-width:500px;margin:auto;border:1px solid #ddd;border-radius:8px;overflow:hidden;">
  <div style="background:#1A2744;color:#fff;padding:20px;text-align:center;">
    <h2 style="margin:0;">Starparth Technologies Pvt. Ltd.</h2>
  </div>
  <div style="padding:24px;">
    <h3 style="color:#1A2744;">Password Reset OTP</h3>
    <p>Use the OTP below to reset your password. It is valid for <strong>10 minutes</strong>.</p>
    <div style="letter-spacing:8px;font-size:32px;font-weight:bold;color:#7B1818;text-align:center;padding:16px;background:#f5f5f5;border-radius:6px;">
      ${otp}
    </div>
    <p style="color:#888;font-size:12px;margin-top:16px;">If you did not request this, ignore this email.</p>
  </div>
</div>
`;

const admitCardEmailHtml = (name) => `
<div style="font-family:Arial,sans-serif;max-width:500px;margin:auto;border:1px solid #ddd;border-radius:8px;overflow:hidden;">
  <div style="background:#1A2744;color:#fff;padding:20px;text-align:center;">
    <h2 style="margin:0;">Starparth Technologies Pvt. Ltd.</h2>
  </div>
  <div style="padding:24px;">
    <h3 style="color:#1A2744;">Admit Card Released</h3>
    <p>Dear <strong>${name}</strong>,</p>
    <p>Your Admit Card for the upcoming examination is now available.</p>
    <p>Please login to the Starparth Portal to download your Admit Card.</p>
    
    <p style="text-align:center; margin-top: 28px; margin-bottom: 28px;">
      <a href="${process.env.CLIENT_URL || 'http://localhost:5177'}/login" style="background:#1A2744;color:#fff;padding:12px 24px;text-decoration:none;border-radius:6px;font-weight:bold;display:inline-block;">Login to Portal</a>
    </p>

    <p style="color:#666;font-size:13px;margin-top:24px; border-top: 1px solid #eee; padding-top: 16px;">
      Please print your admit card and bring it to the exam center along with a valid Govt. ID proof.
    </p>
  </div>
</div>
`;

module.exports = { sendEmail, otpEmailHtml, welcomeEmailHtml, passwordResetEmailHtml, admitCardEmailHtml };
