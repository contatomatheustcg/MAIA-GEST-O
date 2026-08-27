// Gera um token de sessão válido para login local, sem depender do servidor OAuth externo.
// Uso: node scripts/gen-dev-token.mjs
import "dotenv/config";
import { SignJWT } from "jose";

const secret = process.env.JWT_SECRET;
if (!secret) {
  console.error("JWT_SECRET não encontrado. Confira se o arquivo .env existe na raiz do projeto.");
  process.exit(1);
}

const openId = process.env.OWNER_OPEN_ID || "preview-owner";
const appId = process.env.VITE_APP_ID || "local-preview";
const key = new TextEncoder().encode(secret);
const now = Date.now();

const token = await new SignJWT({ openId, appId, name: "Usuário Demo" })
  .setProtectedHeader({ alg: "HS256", typ: "JWT" })
  .setExpirationTime(Math.floor((now + 365 * 86_400_000) / 1000))
  .sign(key);

console.log("\nToken de sessão gerado com sucesso!\n");
console.log(token);
console.log(`
Como usar:
1) Deixe o site aberto em http://localhost:5001
2) Abra o Console do navegador (F12 → aba "Console")
3) Cole a linha abaixo e aperte Enter:

document.cookie = "app_session_id=${token}; path=/; max-age=31536000"; location.reload();
`);
