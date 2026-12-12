export class ApiResponseError extends Error {
  readonly status: number;
  readonly isHtmlFallback: boolean;

  constructor(message: string, status: number, isHtmlFallback = false) {
    super(message);
    this.name = 'ApiResponseError';
    this.status = status;
    this.isHtmlFallback = isHtmlFallback;
  }
}

export async function parseApiJsonResponse<T>(res: Response): Promise<T> {
  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  const rawText = await res.text();
  const trimmed = rawText.trim();

  const looksLikeHtml =
    contentType.includes('text/html') ||
    trimmed.startsWith('<!doctype') ||
    trimmed.startsWith('<!DOCTYPE') ||
    trimmed.startsWith('<html');

  if (looksLikeHtml) {
    throw new ApiResponseError(
      'El servidor devolvió una respuesta temporal en HTML en lugar de JSON (posible tiempo de espera excedido o corte de sesión). Vuelve a intentarlo en unos segundos.',
      res.status || 502,
      true
    );
  }

  if (!trimmed) {
    throw new ApiResponseError(
      `El servidor devolvió una respuesta vacía (HTTP ${res.status}). Vuelve a intentarlo.`,
      res.status || 502,
      false
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    throw new ApiResponseError(
      'La respuesta del servidor no tuvo formato JSON válido. Vuelve a intentarlo.',
      res.status || 502,
      false
    );
  }

  if (!res.ok) {
    const serverMsg =
      typeof parsed === 'object' &&
      parsed !== null &&
      'error' in parsed &&
      typeof (parsed as { error?: unknown }).error === 'string'
        ? (parsed as { error: string }).error
        : `Error del servidor (HTTP ${res.status}).`;
    throw new ApiResponseError(serverMsg, res.status, false);
  }

  return parsed as T;
}
