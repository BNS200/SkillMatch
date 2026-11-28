// Клиент API по контрактам из документа «API и контракты взаимодействия».
const TOKEN_KEY = "skillmatch_token";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
};

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const FALLBACK = {
  400: "Некорректный запрос",
  401: "Требуется авторизация",
  403: "Недостаточно прав для этого действия",
  404: "Не найдено",
  409: "Действие конфликтует с текущим состоянием",
  422: "Данные не прошли проверку",
};

async function call(method, path, body) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  let response;
  try {
    response = await fetch(`/api/v1${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, "network", "Нет связи с сервером. Проверьте, что бэкенд запущен.");
  }

  let data = null;
  const text = await response.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const error = data && data.error;
    throw new ApiError(
      response.status,
      (error && error.code) || "error",
      (error && error.message) || FALLBACK[response.status] || `Ошибка ${response.status}`
    );
  }
  return data;
}

export const api = {
  skills: () => call("GET", "/skills"),
  me: () => call("GET", "/users/me"),
  saveSkills: (knows, learns) => call("PUT", "/users/me/skills", { knows, learns }),
  requests: () => call("GET", "/requests"),
  myRequests: () => call("GET", "/requests?mine=true"),
  request: (id) => call("GET", `/requests/${id}`),
  createRequest: (description, skillIds) => call("POST", "/requests", { description, skillIds }),
  respond: (requestId) => call("POST", `/requests/${requestId}/exchanges`, {}),
  requestExchanges: (requestId) => call("GET", `/requests/${requestId}/exchanges`),
  myExchanges: () => call("GET", "/exchanges"),
  exchange: (id) => call("GET", `/exchanges/${id}`),
  accept: (id) => call("PATCH", `/exchanges/${id}`, { status: "ACCEPTED" }),
};
