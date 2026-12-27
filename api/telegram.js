// Vercel: avisa al administrador de una recarga o retiro. Los secretos van en variables de entorno.
module.exports = async (req, res) => {
  const { SUPABASE_URL: url, SUPABASE_KEY: key, TELEGRAM_BOT_TOKEN: bot, TELEGRAM_CHAT_ID: chat } = process.env;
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
  const t = await fetch(`https://api.telegram.org/bot${bot}/sendMessage`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: chat, text }) });
  res.status(t.ok ? 200 : 502).end();
};
