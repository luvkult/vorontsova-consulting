import { Resend } from "resend";

// Graceful mock — when RESEND_API_KEY is unset (dev without Resend onboarding),
// emails are logged instead of sent. Magic-link / verification still works
// because Auth.js inserts the token regardless of email delivery success.
const apiKey = process.env.RESEND_API_KEY;
const from = process.env.RESEND_FROM ?? "Воронцова Консалтинг <noreply@vorontsova-consulting.ru>";
const appUrl =
  process.env.NEXT_PUBLIC_APP_URL || process.env.AUTH_URL || "http://localhost:3000";

const resend = apiKey ? new Resend(apiKey) : null;

export type SendEmailArgs = {
  to: string;
  subject: string;
  html: string;
  text?: string;
};

export async function sendEmail(args: SendEmailArgs) {
  if (!resend) {
    console.info(`[email mock] to=${args.to} subject="${args.subject}"`);
    if (args.text) console.info(`[email mock] text:\n${args.text}`);
    return { id: "mock", mocked: true };
  }
  const { data, error } = await resend.emails.send({
    from,
    to: args.to,
    subject: args.subject,
    html: args.html,
    text: args.text,
  });
  if (error) throw new Error(`[email] send failed: ${error.message}`);
  return { id: data?.id, mocked: false };
}

// Branded email shell — soft cream background, brand-pink-gradient accent on the
// primary action. Styles are inlined because most clients (Mail.ru, Yandex Mail,
// Gmail) strip <style> blocks and don't respect external CSS.
function shell(opts: { preheader: string; title: string; body: string }) {
  return `<!doctype html>
<html lang="ru">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width" />
    <title>${escape(opts.title)}</title>
  </head>
  <body style="margin:0;padding:0;background:#FAF7F4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','Helvetica Neue',Arial,sans-serif;color:#1a1a1a">
    <span style="display:none!important;visibility:hidden;opacity:0;color:transparent;height:0;width:0;overflow:hidden">${escape(opts.preheader)}</span>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#FAF7F4">
      <tr>
        <td align="center" style="padding:40px 16px">
          <table role="presentation" width="560" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;width:100%;background:#ffffff;border-radius:20px;overflow:hidden">
            <tr>
              <td style="padding:32px 36px 24px;background:linear-gradient(138deg,#F62A89 0%,#CF205D 98.51%);color:#ffffff">
                <div style="font-size:14px;letter-spacing:3px;text-transform:uppercase;opacity:0.9">Воронцова Консалтинг</div>
                <div style="margin-top:6px;font-size:24px;font-weight:700;line-height:1.2">${escape(opts.title)}</div>
              </td>
            </tr>
            <tr>
              <td style="padding:32px 36px 40px;font-size:16px;line-height:1.6;color:#1a1a1a">
                ${opts.body}
              </td>
            </tr>
            <tr>
              <td style="padding:24px 36px 32px;font-size:13px;line-height:1.5;color:#6b6766;border-top:1px solid #f0ebe6">
                Если письмо пришло по ошибке — просто удалите его, никаких действий с вашей стороны не нужно.
                <br /><br />
                © ${new Date().getFullYear()} Школа бизнес-наставничества «Воронцова Консалтинг», Владивосток.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function escape(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function sendVerificationCode(to: string, name: string, code: string) {
  const safeName = name.trim().split(/\s+/)[0] || "Здравствуйте";
  const html = shell({
    preheader: `Ваш код подтверждения: ${code}`,
    title: "Подтвердите email",
    body: `
      <p style="margin:0 0 16px">${escape(safeName)}, чтобы завершить регистрацию в школе «Воронцова Консалтинг», введите код подтверждения:</p>
      <div style="margin:24px 0;padding:24px;background:#FAF7F4;border-radius:14px;text-align:center;font-family:'Menlo','Courier New',monospace;font-size:32px;font-weight:700;letter-spacing:8px;color:#CF205D">${escape(code)}</div>
      <p style="margin:0 0 8px;color:#6b6766;font-size:14px">Код действует 15 минут. Если вы не оформляли регистрацию — проигнорируйте письмо.</p>
    `,
  });
  return sendEmail({
    to,
    subject: `Код подтверждения: ${code}`,
    html,
    text: `Ваш код подтверждения регистрации в Воронцова Консалтинг: ${code}\nКод действует 15 минут.`,
  });
}

export async function sendPasswordReset(to: string, name: string, token: string) {
  const safeName = name.trim().split(/\s+/)[0] || "Здравствуйте";
  const url = `${appUrl}/reset-password?token=${encodeURIComponent(token)}`;
  const html = shell({
    preheader: "Сбросьте пароль по ссылке внутри",
    title: "Сброс пароля",
    body: `
      <p style="margin:0 0 16px">${escape(safeName)}, вы запросили сброс пароля для вашего аккаунта.</p>
      <p style="margin:0 0 24px">Нажмите кнопку ниже, чтобы задать новый пароль. Ссылка действует 1 час и сработает один раз.</p>
      <div style="text-align:center;margin:0 0 24px">
        <a href="${url}" style="display:inline-block;background:linear-gradient(138deg,#F62A89 0%,#CF205D 98.51%);color:#ffffff;text-decoration:none;padding:14px 28px;border-radius:12px;font-weight:700;font-size:16px">Задать новый пароль</a>
      </div>
      <p style="margin:0;color:#6b6766;font-size:13px">Если кнопка не работает, скопируйте ссылку:<br /><a href="${url}" style="color:#CF205D;word-break:break-all">${url}</a></p>
    `,
  });
  return sendEmail({
    to,
    subject: "Сброс пароля — Воронцова Консалтинг",
    html,
    text: `Перейдите по ссылке для сброса пароля (действует 1 час): ${url}`,
  });
}

export async function sendWelcomeEmail(to: string, name: string) {
  const safeName = name.trim().split(/\s+/)[0] || "Здравствуйте";
  const html = shell({
    preheader: "Добро пожаловать в школу!",
    title: "Добро пожаловать!",
    body: `
      <p style="margin:0 0 16px">${escape(safeName)}, рады, что вы с нами.</p>
      <p style="margin:0 0 24px">В личном кабинете вы найдёте свои курсы, домашние задания и расписание сессий с наставниками. Начните с обзорного занятия — оно открыто сразу после покупки любой программы.</p>
      <div style="text-align:center;margin:0 0 16px">
        <a href="${appUrl}/account" style="display:inline-block;background:linear-gradient(138deg,#F62A89 0%,#CF205D 98.51%);color:#ffffff;text-decoration:none;padding:14px 28px;border-radius:12px;font-weight:700;font-size:16px">Перейти в кабинет</a>
      </div>
      <p style="margin:0;color:#6b6766;font-size:13px">Если возникнут вопросы, ответьте на это письмо или напишите в Telegram: <a href="https://t.me/vorontsovadvij" style="color:#CF205D">@vorontsovadvij</a>.</p>
    `,
  });
  return sendEmail({
    to,
    subject: "Добро пожаловать в Воронцова Консалтинг",
    html,
    text: `Добро пожаловать! Личный кабинет: ${appUrl}/account`,
  });
}

// Sent right after payment.succeeded webhook. Combines course access info
// with a password-set link for guest-checkout users (no password yet).
export async function sendCoursePurchaseWelcome(args: {
  to: string;
  name: string;
  courseTitle: string;
  courseSlug: string;
  needsPasswordSetup: boolean;
  passwordSetToken?: string;
}) {
  const safeName = args.name.trim().split(/\s+/)[0] || "Здравствуйте";
  const courseUrl = `${appUrl}/learn/${encodeURIComponent(args.courseSlug)}`;
  const passUrl = args.passwordSetToken
    ? `${appUrl}/reset-password?token=${encodeURIComponent(args.passwordSetToken)}`
    : null;

  const passwordBlock = args.needsPasswordSetup && passUrl
    ? `
      <p style="margin:0 0 16px"><strong>Чтобы войти в кабинет, задайте пароль</strong> по ссылке ниже. Ссылка действует 7 дней.</p>
      <div style="text-align:center;margin:0 0 24px">
        <a href="${passUrl}" style="display:inline-block;background:linear-gradient(138deg,#F62A89 0%,#CF205D 98.51%);color:#ffffff;text-decoration:none;padding:14px 28px;border-radius:12px;font-weight:700;font-size:16px">Задать пароль</a>
      </div>
      <p style="margin:0 0 24px;color:#6b6766;font-size:13px">Если кнопка не работает, скопируйте ссылку:<br /><a href="${passUrl}" style="color:#CF205D;word-break:break-all">${passUrl}</a></p>
    `
    : `
      <div style="text-align:center;margin:0 0 24px">
        <a href="${courseUrl}" style="display:inline-block;background:linear-gradient(138deg,#F62A89 0%,#CF205D 98.51%);color:#ffffff;text-decoration:none;padding:14px 28px;border-radius:12px;font-weight:700;font-size:16px">Перейти к курсу</a>
      </div>
    `;

  const html = shell({
    preheader: `Доступ к курсу «${args.courseTitle}» открыт`,
    title: "Оплата прошла — доступ открыт",
    body: `
      <p style="margin:0 0 16px">${escape(safeName)}, спасибо за покупку курса <strong>«${escape(args.courseTitle)}»</strong>.</p>
      <p style="margin:0 0 16px">Доступ к материалам открыт в личном кабинете.</p>
      ${passwordBlock}
      <p style="margin:0 0 8px;color:#6b6766;font-size:13px">Электронный чек придёт отдельным письмом от ЮKassa.</p>
      <p style="margin:0;color:#6b6766;font-size:13px">Вопросы — ответьте на это письмо или пишите в Telegram: <a href="https://t.me/vorontsovadvij" style="color:#CF205D">@vorontsovadvij</a>.</p>
    `,
  });
  return sendEmail({
    to: args.to,
    subject: `Доступ к курсу «${args.courseTitle}» открыт`,
    html,
    text: args.needsPasswordSetup && passUrl
      ? `Доступ к курсу открыт. Задайте пароль: ${passUrl}\nПосле этого — личный кабинет: ${appUrl}/account`
      : `Доступ к курсу открыт: ${courseUrl}`,
  });
}
