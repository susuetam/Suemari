// Cliente HTTP da API. Em 401 manda para o login.
export class ApiError extends Error {
  constructor(message, status, field) {
    super(message);
    this.status = status;
    this.field = field;
  }
}

export async function api(path, { method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetch(path, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
      credentials: 'same-origin',
    });
  } catch {
    throw new ApiError('Sem conexão com o servidor. Ele está rodando?', 0);
  }
  let data = {};
  try { data = await res.json(); } catch { /* corpo vazio */ }
  if (res.status === 401 && !path.startsWith('/api/auth/')) {
    location.href = `/login?next=${encodeURIComponent(location.pathname)}`;
    throw new ApiError('Sessão expirada.', 401);
  }
  if (!res.ok) throw new ApiError(data.error || 'Algo deu errado.', res.status, data.field);
  return data;
}
