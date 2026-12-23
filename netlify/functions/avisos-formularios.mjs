// Se ejecuta cuando Netlify Forms verifica un envío (los marcados como spam no llegan acá).
// Variables de entorno (Netlify > Project configuration > Environment variables):
//   RESEND_API_KEY   clave de Resend, con permiso de envío
//   EMAIL_REMITENTE  por ejemplo: Decidir Consulting <hola@envios.decidirconsulting.com.ar>
//   EMAIL_AVISOS     destinatarios de los avisos internos, separados por coma
import { avisoInterno, detectarFormulario, respuestaAutomatica } from '../lib/emails.mjs';

const RESPONDER_A = 'info@decidirconsulting.com.ar';
const esEmail = (v) => typeof v === 'string' && /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(v.trim());

async function enviar(clave, mensaje) {
  for (let intento = 1; ; intento++) {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${clave}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(mensaje),
    });
    if (r.ok) return;
    const reintentar = r.status === 429 || r.status >= 500;
    if (!reintentar || intento === 3) throw new Error(`Resend respondió ${r.status}: ${await r.text()}`);
    await new Promise((listo) => setTimeout(listo, 1000 * intento));
  }
}

export default {
  async formSubmitted(event) {
    const datos = event.data;
    const formulario = detectarFormulario(datos);
    if (!formulario) {
      console.error('Envío de un formulario desconocido. Campos:', Object.keys(datos).join(', '));
      return;
    }

    const clave = Netlify.env.get('RESEND_API_KEY');
    const from = Netlify.env.get('EMAIL_REMITENTE');
    const avisos = (Netlify.env.get('EMAIL_AVISOS') ?? '').split(',').map((e) => e.trim()).filter(Boolean);
    if (!clave || !from || !avisos.length) {
      console.error('Faltan variables de entorno: no se envió ningún email.');
      return;
    }

    const email = esEmail(datos.email) ? datos.email.trim() : null;
    const envios = [['aviso interno', { from, to: avisos, reply_to: email ?? undefined, ...avisoInterno(formulario, datos) }]];
    if (email) envios.push(['respuesta automática', { from, to: [email], reply_to: RESPONDER_A, ...respuestaAutomatica(formulario, datos) }]);

    // Son independientes: si uno falla, el otro sale igual. El envío queda siempre guardado en Netlify Forms.
    const resultados = await Promise.allSettled(envios.map(([, mensaje]) => enviar(clave, mensaje)));
    resultados.forEach((r, i) => {
      if (r.status === 'rejected') console.error(`Falló el ${envios[i][0]} de ${formulario}:`, r.reason.message);
    });
  },
};
