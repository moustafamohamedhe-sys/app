const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host:   process.env.EMAIL_HOST,
  port:   parseInt(process.env.EMAIL_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

/**
 * Send order confirmation email to customer.
 * @param {Object} user   - { name, email }
 * @param {Object} order  - order row from DB
 */
async function sendOrderConfirmation(user, order) {
  if (!process.env.EMAIL_USER) {
    console.log('📧 Email skipped (EMAIL_USER not set)');
    return;
  }

  const html = `
    <div style="font-family: sans-serif; max-width: 520px; margin: 0 auto; color: #1a1a2e;">
      <div style="background: #FF6B35; padding: 24px; border-radius: 12px 12px 0 0; text-align: center;">
        <h1 style="color: #fff; margin: 0; font-size: 26px;">🖼 Framely</h1>
        <p style="color: rgba(255,255,255,.85); margin: 8px 0 0; font-size: 15px;">Order Confirmed!</p>
      </div>
      <div style="background: #fff; padding: 28px; border: 1px solid #f0f0f0; border-top: none;">
        <p>Hi <strong>${user.name}</strong>,</p>
        <p>Thank you for your order! Our artisans are already preparing your frames with care. 🎨</p>
        <div style="background: #f7f7f9; border-radius: 8px; padding: 16px; margin: 20px 0;">
          <p style="margin: 0 0 6px; font-size: 13px; color: #6b7280;">Order ID</p>
          <p style="margin: 0; font-weight: 700; font-family: monospace;">${order.id}</p>
        </div>
        <div style="display: flex; justify-content: space-between; margin: 16px 0;">
          <div>
            <p style="margin: 0 0 4px; font-size: 13px; color: #6b7280;">Total Amount</p>
            <p style="margin: 0; font-size: 20px; font-weight: 700; color: #FF6B35;">EGP ${order.total_amount}</p>
          </div>
          <div>
            <p style="margin: 0 0 4px; font-size: 13px; color: #6b7280;">Payment</p>
            <p style="margin: 0; font-weight: 600;">${order.payment_method}</p>
          </div>
        </div>
        <hr style="border: none; border-top: 1px solid #f0f0f0; margin: 20px 0;">
        <p style="color: #6b7280; font-size: 14px; line-height: 1.6;">
          📦 Estimated delivery: <strong>5–7 business days</strong><br>
          📍 Delivering to: ${order.delivery_city}, ${order.delivery_district}
        </p>
        <p style="color: #6b7280; font-size: 14px;">
          Questions? Email us at <a href="mailto:support@framely.com" style="color: #FF6B35;">support@framely.com</a>
        </p>
      </div>
      <div style="background: #f7f7f9; padding: 16px; border-radius: 0 0 12px 12px; text-align: center;">
        <p style="margin: 0; font-size: 12px; color: #9ca3af;">© ${new Date().getFullYear()} Framely. All rights reserved.</p>
      </div>
    </div>
  `;

  await transporter.sendMail({
    from:    process.env.EMAIL_FROM,
    to:      user.email,
    subject: `Your Framely order is confirmed! 🖼 #${order.id.slice(0, 8)}`,
    html,
  });

  console.log(`📧 Confirmation email sent to ${user.email}`);
}

module.exports = { sendOrderConfirmation };
