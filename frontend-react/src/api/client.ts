// ====== Cliente de la API: tipado, manejo de errores y sesion en memoria ======

import type { Sesion } from './types';

// En despliegue se define VITE_API_URL (Vercel); en local, la API de siempre
const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

let sesion: Sesion | null = null;

export function getSesion(): Sesion | null {
  return sesion;
}

export function setSesion(s: Sesion | null): void {
  sesion = s;
}

export function headersAuth(): Record<string, string> {
  if (!sesion) return {};
  if (sesion.token) {
    return { Authorization: `Bearer ${sesion.token}`, 'X-Usuario': sesion.usuario, 'X-Clave': _claveSesion };
  }
  return { 'X-Usuario': sesion.usuario, 'X-Clave': _claveSesion };
}

let _claveSesion = '';

export function setClaveSesion(clave: string): void {
  _claveSesion = clave;
}

export function clearSesion(): void {
  sesion = null;
  _claveSesion = '';
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  auth: boolean = false,
  timeoutMs: number = 15000,
): Promise<T> {
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };
  if (auth && sesion) {
    if (sesion.token) headers['Authorization'] = `Bearer ${sesion.token}`;
    headers['X-Usuario'] = sesion.usuario;
    headers['X-Clave'] = _claveSesion;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(BASE_URL + path, { ...options, headers, signal: controller.signal });
    const body = await res.json().catch(() => null);
    if (!res.ok) {
      const detail = (body as Record<string, unknown>)?.detail;
      let message = typeof detail === 'string' ? detail : `Error ${res.status}`;
      if (Array.isArray(detail)) {
        message = (detail as { loc: string[]; msg: string }[])
          .map((e) => `${e.loc?.slice(1).join('.')}: ${e.msg}`)
          .join(' · ');
      }
      throw new ApiError(res.status, message);
    }
    return body as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof Error && error.name === 'AbortError') {
      throw new ApiError(0, 'La API tardó demasiado. Verifica si el backend está corriendo.');
    }
    throw new ApiError(0, 'No se pudo conectar con la API. Iníciala en localhost:8000.');
  } finally {
    clearTimeout(timer);
  }
}

// GET publico (sin sesion)
export async function get<T>(path: string): Promise<T> {
  return request<T>(path);
}

// GET autenticado
export async function getAuth<T>(path: string): Promise<T> {
  return request<T>(path, {}, true);
}

// POST con JSON
export async function post<T>(
  path: string,
  data: unknown,
  auth: boolean = false,
  timeoutMs: number = 15000,
): Promise<T> {
  return request<T>(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  }, auth, timeoutMs);
}

// POST con FormData (archivos)
export async function postForm<T>(path: string, formData: FormData, auth: boolean = false): Promise<T> {
  return request<T>(path, { method: 'POST', body: formData }, auth);
}

// PUT con JSON
export async function put<T>(path: string, data: unknown, auth: boolean = true): Promise<T> {
  return request<T>(path, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  }, auth);
}

// DELETE
export async function del<T>(path: string, auth: boolean = true): Promise<T> {
  return request<T>(path, { method: 'DELETE' }, auth);
}

// Descarga de archivo autenticado (PDF o apoyo)
export async function downloadArchivo(path: string, filename: string): Promise<void> {
  const res = await fetch(BASE_URL + path, { headers: headersAuth() });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    const detail = (body as Record<string, unknown>)?.detail;
    throw new ApiError(res.status, typeof detail === 'string' ? detail : `Error ${res.status}`);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
