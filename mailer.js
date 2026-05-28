const nodemailer = require('nodemailer');

const transport = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_EMAIL,
    pass: process.env.SMTP_PASSWORD,
  },
  connectionTimeout: 5000,
  greetingTimeout: 5000,
  socketTimeout: 5000,
});

const FROM = `"ЭЛЛЕС" <${process.env.SMTP_EMAIL}>`;

async function trySend(mailOptions) {
  try {
    await transport.sendMail(mailOptions);
  } catch (e) {
    console.warn('[MAILER] Send failed:', e.message);
  }
}

async function sendVerificationCode(email, code) {
  await trySend({
    from: FROM,
    to: email,
    subject: 'Код подтверждения — ЭЛЛЕС',
    text: `Ваш код подтверждения: ${code}\n\nКод действителен 10 минут.\n\nЕсли вы не регистрировались — проигнорируйте это письмо.`,
    html: `<div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:32px;background:#f8f9fa;border-radius:16px">
      <div style="font-size:28px;margin-bottom:8px">✨</div>
      <h2 style="margin:0 0 16px;color:#111">Код подтверждения</h2>
      <p style="margin:0 0 24px;color:#555;font-size:14px">Используйте этот код, чтобы подтвердить email:</p>
      <div style="background:#fff;border-radius:12px;padding:24px;text-align:center;font-size:36px;font-weight:700;letter-spacing:8px;color:#00D4FF;font-family:monospace">${code}</div>
      <p style="margin:24px 0 0;color:#999;font-size:12px">Код действителен 10 минут. Если вы не регистрировались — проигнорируйте это письмо.</p>
    </div>`,
  });
}

async function sendResetCode(email, code) {
  await trySend({
    from: FROM,
    to: email,
    subject: 'Восстановление пароля — ЭЛЛЕС',
    text: `Ваш код для сброса пароля: ${code}\n\nКод действителен 10 минут.\n\nЕсли вы не запрашивали сброс — проигнорируйте это письмо.`,
    html: `<div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:32px;background:#f8f9fa;border-radius:16px">
      <div style="font-size:28px;margin-bottom:8px">🔐</div>
      <h2 style="margin:0 0 16px;color:#111">Восстановление пароля</h2>
      <p style="margin:0 0 24px;color:#555;font-size:14px">Используйте этот код, чтобы сбросить пароль:</p>
      <div style="background:#fff;border-radius:12px;padding:24px;text-align:center;font-size:36px;font-weight:700;letter-spacing:8px;color:#FFD740;font-family:monospace">${code}</div>
      <p style="margin:24px 0 0;color:#999;font-size:12px">Код действителен 10 минут. Если вы не запрашивали сброс — проигнорируйте это письмо.</p>
    </div>`,
  });
}

async function sendWelcome(email, name) {
  await trySend({
    from: FROM,
    to: email,
    subject: 'Добро пожаловать в ЭЛЛЕС!',
    text: `Привет, ${name}!\n\nДобро пожаловать в ЭЛЛЕС — твой персональный фитнес-трекер.\n\nНачинай отслеживать питание, голодание, воду и прогресс.\n\nС заботой, команда ЭЛЛЕС`,
    html: `<div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:32px;background:#f8f9fa;border-radius:16px">
      <div style="font-size:28px;margin-bottom:8px">✨</div>
      <h2 style="margin:0 0 8px;color:#111">Добро пожаловать, ${name}!</h2>
      <p style="margin:0 0 24px;color:#555;font-size:14px">Твой персональный фитнес-трекер готов к работе.</p>
      <p style="color:#999;font-size:12px">С заботой, команда ЭЛЛЕС</p>
    </div>`,
  });
}

module.exports = { sendVerificationCode, sendResetCode, sendWelcome };
