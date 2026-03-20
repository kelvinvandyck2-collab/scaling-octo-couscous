const nodemailer = require('nodemailer');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

// Create transporter
const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

// Send approval/rejection email
const sendApprovalEmail = async (application, status) => {
  try {
    // Check if SMTP is configured
    if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
      console.warn('SMTP not configured. Skipping email send.');
      return false;
    }

    const transporter = createTransporter();

    // Verify connection
    await transporter.verify();

    const subject = status === 'accepted'
      ? 'Congratulations! Your Application Has Been Approved'
      : 'Update on Your Job Application';

    const htmlContent = status === 'accepted' ? `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 20px auto; border: 1px solid #e0e0e0; border-radius: 12px; overflow: hidden;">
        <div style="background-color: #166534; padding: 20px; text-align: center;">
          <img src="cid:logo" alt="Land O'Lakes Farm Solutions Logo" style="width: 120px; height: auto;"/>
        </div>
        <div style="padding: 30px;">
          <h2 style="color: #166534;">Congratulations, ${application.full_name}!</h2>
          <p>We're pleased to inform you that your application for employment with Land O'Lakes Farm Solutions has been <strong>approved</strong>.</p>

          <div style="background: #dcfce7; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 5px solid #16a34a;">
            <h3 style="color: #166534; margin-top: 0;">Next Steps:</h3>
            <ul style="color: #14532d; padding-left: 20px;">
              <li>Our HR team will contact you within 3-5 business days to discuss onboarding.</li>
              <li>Please prepare your identification documents.</li>
              <li>Review our employee handbook (which will be provided upon contact).</li>
            </ul>
          </div>

          <p>If you have any questions, please don't hesitate to contact us at <a href="mailto:hr@landolakesfarms.com" style="color: #166534;">hr@landolakesfarms.com</a>.</p>

          <p style="margin-top: 30px; color: #555;">Best regards,<br>
          <strong>Land O'Lakes Farm Solutions HR Team</strong></p>
        </div>
      </div>
    ` : `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 20px auto; border: 1px solid #e0e0e0; border-radius: 12px; overflow: hidden;">
        <div style="background-color: #f3f4f6; padding: 20px; text-align: center;">
          <img src="cid:logo" alt="Land O'Lakes Farm Solutions Logo" style="width: 120px; height: auto;"/>
        </div>
        <div style="padding: 30px;">
          <h2 style="color: #991b1b;">Application Update</h2>
          <p>Dear ${application.full_name},</p>

          <p>Thank you for your interest in joining Land O'Lakes Farm Solutions. After careful review of your application, we regret to inform you that we are unable to proceed with your candidacy at this time.</p>

          <div style="background: #fef3c7; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 5px solid #f59e0b;">
            <p style="margin: 0; color: #92400e;">We appreciate the time and effort you invested in your application. We encourage you to apply for future opportunities that match your qualifications.</p>
          </div>

          <p>If you have any questions about this decision, please contact us at <a href="mailto:hr@landolakesfarms.com" style="color: #166534;">hr@landolakesfarms.com</a>.</p>

          <p style="margin-top: 30px; color: #555;">Best regards,<br>
          <strong>Land O'Lakes Farm Solutions HR Team</strong></p>
        </div>
      </div>
    `;

    const mailOptions = {
      from: `"Land O'Lakes Farm Solutions" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
      to: application.email,
      subject: subject,
      html: htmlContent,
      attachments: [
        {
          filename: 'logo.png',
          path: path.join(__dirname, '..', 'logo.png'),
          cid: 'logo' // content id
        }
      ]
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Message sent: %s', info.messageId);
    return true;
  } catch (error) {
    console.error('Error sending email:', error);
    return false;
  }
};

module.exports = {
  sendApprovalEmail,
};