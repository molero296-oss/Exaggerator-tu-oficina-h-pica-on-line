// Vercel: avisa al administrador de una recarga o retiro. Los secretos van en variables de entorno.
const tg = (metodo, datos) => fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/${metodo}`, {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos) });

// cuando tocas Aprobar o Rechazar en Telegram
async function boton(req, res) {
  const { SUPABASE_URL: url, SUPABASE_SERVICE_KEY: llave, TELEGRAM_CHAT_ID: chat, TELEGRAM_WEBHOOK_SECRET: secreto } = process.env;
  if (!secreto || req.headers['x-telegram-bot-api-secret-token'] !== secreto) return res.status(401).end();
  const q = req.body && req.body.callback_query;
  if (!q || !q.message || String(q.message.chat.id) !== String(chat)) return res.status(200).end();
  const [accion, id] = String(q.data).split(':');
  const headers = { apikey: llave, 'Content-Type': 'application/json' };
  if (llave.startsWith('eyJ')) headers.Authorization = 'Bearer ' + llave;
  const r = await fetch(url + '/rest/v1/rpc/resolver_bot', { method: 'POST', headers, body: JSON.stringify({ p_id: +id, p_aprobar: accion === 'a' }) });
  const texto = r.ok ? await r.json() : 'Error: no se pudo resolver';
  await tg('answerCallbackQuery', { callback_query_id: q.id, text: texto });
  if (r.ok) await tg('editMessageText', { chat_id: chat, message_id: q.message.message_id, text: q.message.text + '\n\n' + texto });
  res.status(200).end();
}

module.exports = async (req, res) => {
  if (req.headers['x-telegram-bot-api-secret-token']) return boton(req, res);
  const { SUPABASE_URL: url, SUPABASE_KEY: key, TELEGRAM_CHAT_ID: chat } = process.env;
  const auth = req.headers.authorization || '';
  if (req.method !== 'POST' || !auth.startsWith('Bearer ')) return res.status(401).end();
  const headers = { apikey: key, Authorization: auth };
  const leer = async ruta => { const r = await fetch(url + ruta, { headers }); return r.ok ? r.json() : null; };
  const yo = await leer('/auth/v1/user');
  if (!yo) return res.status(401).end();
  // solo una solicitud propia, pendiente y recién creada
  const desde = new Date(Date.now() - 60000).toISOString();
  const [s] = (await leer(`/rest/v1/solicitudes?usuario=eq.${yo.id}&estado=eq.pendiente&creada=gte.${desde}&order=id.desc&limit=1`)) || [];
  if (!s) return res.status(204).end();
  const [p] = (await leer(`/rest/v1/perfiles?id=eq.${yo.id}`)) || [];
  if (!p) return res.status(204).end();
  const text = [s.tipo === 'recarga' ? 'NUEVA RECARGA' : 'NUEVO RETIRO', `${p.nombre} ${p.apellido}`,
    `Cédula: ${p.cedula}`, `Teléfono: ${p.telefono}`, `Banco: ${s.banco}`,
    s.referencia && `Referencia: ${s.referencia}`,
    `Monto: ${(s.monto / 100).toLocaleString('es-VE')} Bs`].filter(Boolean).join('\n');
  const t = await tg('sendMessage', { chat_id: chat, text, reply_markup: { inline_keyboard: [[
    { text: s.tipo === 'recarga' ? '✅ Aprobar' : '✅ Ya pagué', callback_data: 'a:' + s.id },
    { text: '❌ Rechazar', callback_data: 'r:' + s.id }]] } });
  res.status(t.ok ? 200 : 502).end();
};
