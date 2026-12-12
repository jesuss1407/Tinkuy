import test from 'node:test';
import assert from 'node:assert/strict';
import { ApiResponseError, parseApiJsonResponse } from './chatResponse.ts';

test('parseApiJsonResponse devuelve JSON válido correctamente', async () => {
  const res = new Response(
    JSON.stringify({ reply: 'En Loreto hay 1,995 colegios sin electricidad.', toolsUsed: [] }),
    {
      status: 200,
      headers: { 'content-type': 'application/json; charset=utf-8' },
    }
  );

  const data = await parseApiJsonResponse<{ reply: string }>(res);
  assert.equal(data.reply, 'En Loreto hay 1,995 colegios sin electricidad.');
});

test('parseApiJsonResponse convierte <!doctype html> en mensaje claro sin SyntaxError', async () => {
  const res = new Response('<!doctype html><html><body>504 Gateway Timeout</body></html>', {
    status: 504,
    headers: { 'content-type': 'text/html' },
  });

  await assert.rejects(
    () => parseApiJsonResponse(res),
    (err: unknown) =>
      err instanceof ApiResponseError &&
      err.isHtmlFallback === true &&
      err.message.includes('HTML') &&
      !err.message.includes('Unexpected token')
  );
});

test('parseApiJsonResponse propaga mensaje de error JSON del servidor', async () => {
  const res = new Response(
    JSON.stringify({ error: 'Se alcanzó el límite temporal de consultas.' }),
    {
      status: 502,
      headers: { 'content-type': 'application/json' },
    }
  );

  await assert.rejects(
    () => parseApiJsonResponse(res),
    (err: unknown) =>
      err instanceof ApiResponseError &&
      err.status === 502 &&
      err.message === 'Se alcanzó el límite temporal de consultas.'
  );
});
