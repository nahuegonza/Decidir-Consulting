// Plantillas de los emails que salen al completar un formulario del sitio.
// Cada formulario genera dos: un aviso interno y una respuesta automática.

const SITIO = 'https://decidirconsulting.netlify.app';
const WHATSAPP = '5491162178771';
const EMAIL = 'info@decidirconsulting.com.ar';
const BUSQUEDAS = 'https://www.linkedin.com/company/decidir-consulting/jobs/';

const FUENTE = "font-family:Poppins,'Segoe UI',Arial,sans-serif;";
const COLOR = { fondo: '#FBF6F0', tarjeta: '#FFFFFF', tinta: '#2A1233', suave: '#5E4B63', acento: '#9F0D58', oscuro: '#3B1446', linea: '#EADFD8', campo: '#F4ECE6' };

const FORMULARIOS = {
  diagnostico: {
    asunto: 'Nuevo pedido de diagnóstico',
    bajada: 'Llegó desde la página de Diagnóstico.',
    campos: [['organizacion', 'Organización'], ['cargo', 'Cargo'], ['tamano', 'Tamaño'], ['desafio', 'Principal desafío'], ['email', 'Email'], ['telefono', 'WhatsApp']],
    respuesta: {
      asunto: 'Recibimos tu pedido de diagnóstico',
      titulo: 'Recibimos tu pedido de diagnóstico',
      parrafos: ['Gracias por escribirnos. Te contactamos en menos de 24 horas hábiles para coordinar la primera reunión, que no tiene costo.'],
      pasosTitulo: 'Cómo sigue',
      pasos: ['Coordinamos la reunión, por videollamada o presencial.', 'Hacemos una primera lectura de la estructura, la cultura, el liderazgo y el talento de tu organización.', 'Si decidís avanzar, te presentamos una propuesta con alcance, etapas, plazos y honorarios.'],
      boton: ['Conocer cómo trabajamos', `${SITIO}/#metodo`],
    },
  },
  contacto: {
    asunto: 'Nueva consulta',
    bajada: 'Llegó desde la página de Contacto.',
    campos: [['organizacion', 'Organización'], ['servicio', 'Tema'], ['email', 'Email'], ['telefono', 'Teléfono o WhatsApp']],
    mensaje: 'consulta',
    respuesta: {
      asunto: 'Recibimos tu consulta',
      titulo: 'Recibimos tu consulta',
      parrafos: ['Gracias por escribirnos. Te respondemos en menos de 24 horas hábiles.', 'Mientras tanto, podés conocer las soluciones que ofrecemos para empresas y para personas.'],
      boton: ['Ver las soluciones', `${SITIO}/#soluciones`],
    },
  },
  cv: {
    asunto: 'Nuevo CV',
    bajada: 'Llegó desde el formulario "Dejá tu CV".',
    campos: [['area', 'Área de interés'], ['email', 'Email'], ['telefono', 'Teléfono']],
    archivo: 'cv',
    respuesta: {
      asunto: 'Recibimos tu CV',
      titulo: 'Recibimos tu CV',
      parrafos: ['Gracias por compartirlo. Lo sumamos a nuestra base para futuras búsquedas y, si tu perfil coincide con una, te vamos a contactar.', 'Las búsquedas vigentes se publican en LinkedIn, donde podés postularte directamente.'],
      boton: ['Ver búsquedas activas', BUSQUEDAS],
    },
  },
};

const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const texto = (v) => (typeof v === 'string' ? v.trim() : '');
const unaLinea = (v) => texto(v).replace(/\s+/g, ' ').slice(0, 120);

// El evento de Netlify no garantiza el nombre del formulario: si falta, se deduce de sus campos.
export function detectarFormulario(datos) {
  const nombre = datos['form-name'];
  if (Object.hasOwn(FORMULARIOS, nombre ?? '')) return nombre;
  if ('desafio' in datos) return 'diagnostico';
  if ('area' in datos) return 'cv';
  if ('consulta' in datos) return 'contacto';
  return null;
}

// La respuesta automática va a una dirección que nadie verificó. Por eso solo repite
// el primer nombre, y solo si son letras: así no sirve para enviar textos ajenos.
export function primerNombre(nombre) {
  const primero = texto(nombre).split(/\s+/)[0];
  return /^[\p{L}'’-]{2,20}$/u.test(primero) ? primero : '';
}

// Número para wa.me. Los celulares argentinos llevan un 9 después del 54.
export function numeroWhatsapp(telefono) {
  const t = texto(telefono);
  let n = t.replace(/\D/g, '');
  if (t.startsWith('+') && !n.startsWith('54')) return n.length >= 8 && n.length <= 15 ? n : '';
  n = n.replace(/^0+/, '');
  if (n.startsWith('54') && n.length >= 12) n = n.slice(2);
  if (n.startsWith('9') && n.length === 11) n = n.slice(1);
  return n.length === 10 ? `549${n}` : '';
}

function enlaceArchivo(valor) {
  let v = valor;
  if (typeof v === 'string' && v.startsWith('{')) {
    try { v = JSON.parse(v); } catch { return ''; }
  }
  const url = typeof v === 'object' && v ? v.url : v;
  return typeof url === 'string' && url.startsWith('https://') ? url : '';
}

const boton = (etiqueta, url, principal = true) =>
  `<a href="${esc(url)}" style="${FUENTE}display:inline-block;margin:0 8px 10px 0;padding:13px 24px;border-radius:999px;font-size:15px;font-weight:600;text-decoration:none;${principal ? `background:${COLOR.acento};color:#FFFFFF;border:1px solid ${COLOR.acento};` : `background:${COLOR.tarjeta};color:${COLOR.tinta};border:1px solid ${COLOR.linea};`}">${esc(etiqueta)}</a>`;

const parrafo = (t) => `<p style="${FUENTE}margin:0 0 16px;font-size:16px;line-height:1.6;color:${COLOR.suave};">${esc(t)}</p>`;

function plantilla({ titulo, vistaPrevia, cuerpo, pie }) {
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(titulo)}</title></head>
<body style="margin:0;padding:0;background:${COLOR.fondo};">
<div style="display:none;max-height:0;overflow:hidden;">${esc(vistaPrevia)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${COLOR.fondo};"><tr><td align="center" style="padding:28px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;">
<tr><td style="background:${COLOR.oscuro};border-radius:22px 22px 0 0;padding:22px 32px;"><img src="${SITIO}/logo-white.png" width="83" height="54" alt="Decidir Consulting" style="display:block;border:0;color:#FFFFFF;${FUENTE}font-size:18px;"></td></tr>
<tr><td style="background:${COLOR.tarjeta};padding:32px;">
<h1 style="${FUENTE}margin:0 0 16px;font-size:25px;line-height:1.2;font-weight:700;color:${COLOR.tinta};">${esc(titulo)}</h1>
${cuerpo}
</td></tr>
<tr><td style="background:${COLOR.tarjeta};border-top:1px solid ${COLOR.linea};border-radius:0 0 22px 22px;padding:20px 32px;${FUENTE}font-size:13px;line-height:1.6;color:${COLOR.suave};">${pie}</td></tr>
</table></td></tr></table></body></html>`;
}

export function avisoInterno(formulario, datos) {
  const f = FORMULARIOS[formulario];
  const nombre = unaLinea(datos.nombre) || 'Sin nombre';
  const organizacion = unaLinea(datos.organizacion);
  const email = texto(datos.email);
  const filas = [['Nombre', nombre], ...f.campos.map(([campo, etiqueta]) => [etiqueta, texto(datos[campo])])].filter(([, v]) => v);
  const mensaje = f.mensaje ? texto(datos[f.mensaje]) : '';
  const archivo = f.archivo ? enlaceArchivo(datos[f.archivo]) : '';
  const wa = numeroWhatsapp(datos.telefono);

  const botones = [
    archivo && ['Descargar CV', archivo],
    email && ['Responder por email', `mailto:${encodeURIComponent(email).replace('%40', '@')}`],
    wa && ['Escribir por WhatsApp', `https://wa.me/${wa}`],
  ].filter(Boolean);

  const tabla = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 22px;">${filas.map(([k, v]) =>
    `<tr><td valign="top" width="36%" style="${FUENTE}padding:11px 12px 11px 0;border-bottom:1px solid ${COLOR.linea};font-size:14px;color:${COLOR.suave};">${esc(k)}</td><td valign="top" style="${FUENTE}padding:11px 0;border-bottom:1px solid ${COLOR.linea};font-size:15px;font-weight:600;color:${COLOR.tinta};word-break:break-word;">${esc(v)}</td></tr>`).join('')}</table>`;
  const cita = mensaje ? `<div style="${FUENTE}margin:0 0 22px;padding:16px 18px;border-radius:14px;background:${COLOR.campo};font-size:15px;line-height:1.6;color:${COLOR.tinta};white-space:pre-line;word-break:break-word;">${esc(mensaje)}</div>` : '';

  return {
    subject: `${f.asunto}: ${nombre}${organizacion ? ` (${organizacion})` : ''}`,
    html: plantilla({
      titulo: f.asunto,
      vistaPrevia: [nombre, organizacion, unaLinea(datos.desafio || mensaje || datos.area)].filter(Boolean).join(' · '),
      cuerpo: parrafo(f.bajada) + tabla + cita + botones.map(([t, u], i) => boton(t, u, i === 0)).join(''),
      pie: 'Aviso automático del sitio de Decidir Consulting. Si respondés este email, le llega a la persona que completó el formulario.',
    }),
    text: [f.asunto, '', ...filas.map(([k, v]) => `${k}: ${v}`), ...(mensaje ? ['', mensaje] : []), ...(archivo ? ['', `CV: ${archivo}`] : [])].join('\n'),
  };
}

export function respuestaAutomatica(formulario, datos) {
  const r = FORMULARIOS[formulario].respuesta;
  const nombre = primerNombre(datos.nombre);
  const saludo = nombre ? `Hola, ${nombre}:` : 'Hola:';
  const pasos = r.pasos ? `<p style="${FUENTE}margin:22px 0 10px;font-size:16px;font-weight:700;color:${COLOR.tinta};">${esc(r.pasosTitulo)}</p><table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 20px;">${r.pasos.map((p, i) =>
    `<tr><td valign="top" style="${FUENTE}padding:4px 14px 10px 0;font-size:18px;font-weight:700;color:${COLOR.acento};">${i + 1}</td><td valign="top" style="${FUENTE}padding:4px 0 10px;font-size:15px;line-height:1.6;color:${COLOR.suave};">${esc(p)}</td></tr>`).join('')}</table>` : '';
  const wa = `https://wa.me/${WHATSAPP}`;

  return {
    subject: r.asunto,
    html: plantilla({
      titulo: r.titulo,
      vistaPrevia: r.parrafos[0],
      cuerpo: parrafo(saludo) + r.parrafos.map(parrafo).join('') + pasos + boton(r.boton[0], r.boton[1]) + (formulario === 'cv' ? '' : boton('Escribinos por WhatsApp', wa, false)),
      pie: `<b style="color:${COLOR.tinta};">Decidir Consulting</b><br>WhatsApp +54 9 11 6217-8771 · <a href="mailto:${EMAIL}" style="color:${COLOR.acento};">${EMAIL}</a><br><br>Recibís este email porque alguien completó un formulario en nuestro sitio con esta dirección. Si no fuiste vos, podés ignorarlo. <a href="${SITIO}/privacidad" style="color:${COLOR.acento};">Política de privacidad</a>`,
    }),
    text: [saludo, '', ...r.parrafos, ...(r.pasos ? ['', `${r.pasosTitulo}:`, ...r.pasos.map((p, i) => `${i + 1}. ${p}`)] : []), '', `${r.boton[0]}: ${r.boton[1]}`, '', 'Decidir Consulting', `WhatsApp +54 9 11 6217-8771 · ${EMAIL}`, '', 'Si no completaste un formulario en nuestro sitio, podés ignorar este email.'].join('\n'),
  };
}
