// Correr con: node --test tests/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import funcion from '../netlify/functions/avisos-formularios.mjs';
import { avisoInterno, detectarFormulario, numeroWhatsapp, primerNombre } from '../netlify/lib/emails.mjs';

const VARIABLES = { RESEND_API_KEY: 'clave', EMAIL_REMITENTE: 'Decidir <hola@envios.ejemplo.com>', EMAIL_AVISOS: 'uno@ejemplo.com, dos@ejemplo.com' };
const diagnostico = { nombre: 'Ana Pérez', organizacion: 'Acme', email: 'ana@ejemplo.com', telefono: '', desafio: 'Liderazgo y sucesión', tamano: '51 a 200 personas', cargo: '' };

async function ejecutar(data, { variables = VARIABLES, estados = [] } = {}) {
  const enviados = [];
  globalThis.Netlify = { env: { get: (k) => variables[k] } };
  globalThis.fetch = async (_url, opciones) => {
    enviados.push(JSON.parse(opciones.body));
    return new Response('{}', { status: estados.shift() ?? 200 });
  };
  await funcion.formSubmitted({ data });
  return enviados;
}

test('cada envío genera un aviso interno y una respuesta automática', async () => {
  const [aviso, respuesta] = await ejecutar(diagnostico);
  assert.deepEqual(aviso.to, ['uno@ejemplo.com', 'dos@ejemplo.com']);
  assert.equal(aviso.reply_to, 'ana@ejemplo.com');
  assert.equal(aviso.subject, 'Nuevo pedido de diagnóstico: Ana Pérez (Acme)');
  assert.ok(!aviso.html.includes('Cargo'), 'los campos vacíos no se muestran');
  assert.deepEqual(respuesta.to, ['ana@ejemplo.com']);
  assert.ok(respuesta.html.includes('Hola, Ana:'));
});

test('sin configuración no se envía nada', async () => {
  assert.equal((await ejecutar(diagnostico, { variables: {} })).length, 0);
});

test('un email inválido no recibe respuesta automática', async () => {
  assert.equal((await ejecutar({ ...diagnostico, email: 'a@b.com, c@d.com' })).length, 1);
});

test('reintenta ante un error temporal y no ante uno definitivo', async () => {
  assert.equal((await ejecutar(diagnostico, { estados: [500, 200, 200] })).length, 3);
  assert.equal((await ejecutar(diagnostico, { estados: [422, 422] })).length, 2);
});

test('la respuesta automática no repite texto escrito por quien completa el formulario', async () => {
  const [aviso, respuesta] = await ejecutar({ nombre: 'http://spam.com Comprá', email: 'x@ejemplo.com', consulta: '<b>oferta</b>', servicio: 'Otra consulta' });
  assert.ok(aviso.html.includes('&lt;b&gt;oferta&lt;/b&gt;'));
  assert.ok(!/spam|oferta/.test(respuesta.html + respuesta.text + respuesta.subject));
});

test('reconoce el formulario por su nombre o por sus campos', () => {
  assert.equal(detectarFormulario({ 'form-name': 'cv' }), 'cv');
  assert.equal(detectarFormulario({ desafio: '' }), 'diagnostico');
  assert.equal(detectarFormulario({ consulta: '' }), 'contacto');
  assert.equal(detectarFormulario({ area: '' }), 'cv');
  assert.equal(detectarFormulario({ otro: '' }), null);
});

test('arma el número de WhatsApp', () => {
  for (const t of ['+541158695181', '+54 9 11 5869-5181', '011 5869-5181', '1158695181']) assert.equal(numeroWhatsapp(t), '5491158695181', t);
  assert.equal(numeroWhatsapp('+56 9 1234 5678'), '56912345678');
  assert.equal(numeroWhatsapp('5869-5181'), '');
});

test('usa solo un primer nombre válido', () => {
  assert.equal(primerNombre('  María José'), 'María');
  assert.equal(primerNombre('www.x.com'), '');
});

test('enlaza el CV si llega como objeto, JSON o URL', () => {
  const url = 'https://archivos.ejemplo.com/cv.pdf';
  for (const cv of [{ url }, JSON.stringify({ url }), url]) assert.ok(avisoInterno('cv', { nombre: 'Ana', cv }).html.includes(url));
});
