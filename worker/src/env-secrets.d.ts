// Optional runtime secrets configured via Cloudflare Dashboard or `wrangler secret put`.
// Kept separate from wrangler.jsonc vars so secret values never enter source control.
interface Env {
  DISCORD_WEBHOOK_URL?: string;
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_CHAT_ID?: string;
  RESEND_API_KEY?: string;
  GITHUB_TOKEN?: string;
  RATE_LIMIT_SALT?: string;
}
