// Hier praten we met de Express-API. Alle adressen beginnen met /api:
// de proxy van Angular stuurt ze door naar http://localhost:3000.
export async function api(path: string, options: RequestInit = {}) {
  const response = await fetch('/api' + path, options);

  // 204 No Content: de server stuurt niets terug
  if (response.status === 204) {
    return null;
  }

  const data = await response.json();

  // Bij een fout stuurt onze API altijd { "error": "..." }
  if (!response.ok) {
    throw new Error(data.error);
  }

  return data;
}

// Hetzelfde, maar met een JSON-body (voor POST en PUT)
export function sendJson(method: string, path: string, body: object) {
  return api(path, {
    method: method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}
