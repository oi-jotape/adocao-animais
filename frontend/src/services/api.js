const RAW_BASE_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';
export const API_BASE_URL = RAW_BASE_URL.replace(/\/+$/, '');

const ACCESS_KEY = 'abrigo_patas_access_token';
const REFRESH_KEY = 'abrigo_patas_refresh_token';

let refreshPromise = null;
let unauthorizedHandler = null;

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

export function getAccessToken() {
  return localStorage.getItem(ACCESS_KEY);
}

export function getRefreshToken() {
  return localStorage.getItem(REFRESH_KEY);
}

export function saveTokens({ access, refresh }) {
  if (access) localStorage.setItem(ACCESS_KEY, access);
  if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
}

export function clearTokens() {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

export class ApiError extends Error {
  constructor(status, message, fieldErrors = {}, data = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
    this.data = data;
  }
}

export function parseApiError(status, data) {
  if (status === 403) {
    const msg =
      (data && typeof data === 'object' && typeof data.detail === 'string' && data.detail) ||
      'Você não tem permissão para esta ação.';
    return new ApiError(403, msg, {}, data);
  }

  if (status === 404) {
    return new ApiError(404, 'Não encontrado.', {}, data);
  }

  if (status === 401) {
    const msg =
      (data && typeof data === 'object' && typeof data.detail === 'string' && data.detail) ||
      'Sua sessão expirou. Entre novamente.';
    return new ApiError(401, msg, {}, data);
  }

  const fieldErrors = {};
  const generalMessages = [];

  if (data && typeof data === 'object' && !Array.isArray(data)) {
    for (const [key, value] of Object.entries(data)) {
      const messages = Array.isArray(value)
        ? value.map((item) => String(item))
        : typeof value === 'string'
          ? [value]
          : [];

      if (key === 'detail' || key === 'non_field_errors') {
        generalMessages.push(...messages);
      } else if (messages.length > 0) {
        fieldErrors[key] = messages.join(' ');
      }
    }
  } else if (Array.isArray(data)) {
    generalMessages.push(...data.map((item) => String(item)));
  }

  let message = generalMessages.join(' ');
  if (!message) {
    if (Object.keys(fieldErrors).length > 0) {
      message = 'Revise os campos destacados abaixo.';
    } else if (status >= 500) {
      message = 'Erro interno no servidor. Tente novamente em instantes.';
    } else {
      message = 'Não foi possível concluir a requisição.';
    }
  }

  return new ApiError(status, message, fieldErrors, data);
}

async function readResponseBody(response) {
  if (response.status === 204) return null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      return await response.json();
    } catch {
      return null;
    }
  }
  const text = await response.text();
  return text ? { detail: text } : null;
}

async function renovarAccessToken() {
  const refresh = getRefreshToken();
  if (!refresh) return null;

  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const resp = await fetch(`${API_BASE_URL}/auth/renovar/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ refresh }),
        });
        if (!resp.ok) {
          clearTokens();
          return null;
        }
        const payload = await resp.json();
        if (!payload?.access) {
          clearTokens();
          return null;
        }
        saveTokens({ access: payload.access });
        return payload.access;
      } catch {
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }

  return refreshPromise;
}

export function buildQuery(params = {}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    search.set(key, String(value));
  });
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

export async function apiRequest(
  path,
  { method = 'GET', body, auth = true, isFormData = false, _retried = false } = {},
) {
  const headers = { Accept: 'application/json' };

  let requestBody = undefined;
  if (body !== undefined && body !== null) {
    if (isFormData || body instanceof FormData) {
      requestBody = body;
    } else {
      headers['Content-Type'] = 'application/json';
      requestBody = JSON.stringify(body);
    }
  }

  if (auth) {
    const token = getAccessToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: requestBody,
    });
  } catch {
    throw new ApiError(
      0,
      'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.',
    );
  }

  if (response.status === 401 && auth && !_retried && getRefreshToken()) {
    const newAccess = await renovarAccessToken();
    if (newAccess) {
      return apiRequest(path, {
        method,
        body,
        auth,
        isFormData,
        _retried: true,
      });
    }
    clearTokens();
    if (unauthorizedHandler) {
      unauthorizedHandler();
    }
  } else if (response.status === 401 && auth) {
    clearTokens();
    if (unauthorizedHandler) {
      unauthorizedHandler();
    }
  }

  const data = await readResponseBody(response);
  if (!response.ok) {
    throw parseApiError(response.status, data);
  }

  return data;
}

export const api = {
  // Autenticação
  cadastro: (payload) =>
    apiRequest('/auth/cadastro/', { method: 'POST', body: payload, auth: false }),
  login: (payload) =>
    apiRequest('/auth/login/', { method: 'POST', body: payload, auth: false }),
  eu: () => apiRequest('/auth/eu/'),
  atualizarPerfil: (payload) =>
    apiRequest('/auth/eu/', { method: 'PATCH', body: payload }),
  alterarSenha: (payload) =>
    apiRequest('/auth/alterar-senha/', { method: 'POST', body: payload }),

  // Animais
  estatisticasAnimais: () => apiRequest('/animais/estatisticas/', { auth: false }),
  listarAnimais: (params = {}) =>
    apiRequest(`/animais/${buildQuery(params)}`, { auth: false }),
  detalharAnimal: (id) => apiRequest(`/animais/${id}/`, { auth: false }),
  criarAnimal: (formData) =>
    apiRequest('/animais/', { method: 'POST', body: formData, isFormData: true }),
  atualizarAnimal: (id, formData) =>
    apiRequest(`/animais/${id}/`, { method: 'PATCH', body: formData, isFormData: true }),
  excluirAnimal: (id) => apiRequest(`/animais/${id}/`, { method: 'DELETE' }),

  // Pedidos de adoção
  listarPedidos: (params = {}) => apiRequest(`/pedidos/${buildQuery(params)}`),
  detalharPedido: (id) => apiRequest(`/pedidos/${id}/`),
  criarPedido: (payload) =>
    apiRequest('/pedidos/', { method: 'POST', body: payload }),
  analisarPedido: (id) =>
    apiRequest(`/pedidos/${id}/analisar/`, { method: 'POST' }),
  aprovarPedido: (id, resposta = '') =>
    apiRequest(`/pedidos/${id}/aprovar/`, { method: 'POST', body: { resposta } }),
  recusarPedido: (id, resposta) =>
    apiRequest(`/pedidos/${id}/recusar/`, { method: 'POST', body: { resposta } }),
  cancelarPedido: (id) =>
    apiRequest(`/pedidos/${id}/cancelar/`, { method: 'POST' }),

  // Histórias de adoção
  listarHistorias: (params = {}) =>
    apiRequest(`/historias/${buildQuery(params)}`, { auth: false }),
  criarHistoria: (formData) =>
    apiRequest('/historias/', { method: 'POST', body: formData, isFormData: true }),
  removerHistoria: (id) => apiRequest(`/historias/${id}/`, { method: 'DELETE' }),
};
