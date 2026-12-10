import { json } from '../_common.js';
export async function onRequestGet({ env }) {
  return json({ clientId: env.GOOGLE_CLIENT_ID || null });
}
