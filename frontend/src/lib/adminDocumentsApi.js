// Browser client for the administrator document endpoints.
// The Supabase session token is sent as a Bearer token to the Flask backend.
// No Gemini key or service-role key is used in frontend code.

import { isSupabaseConfigured, supabase } from './supabase.js';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
const REQUEST_TIMEOUT_MS = 20000;
const UPLOAD_TIMEOUT_MS = 120000;

export class AdminDocumentsApiError extends Error {
  constructor(message, code = 'api_error', status = 0) {
    super(message);
    this.name = 'AdminDocumentsApiError';
    this.code = code;
    this.status = status;
  }
}

function apiUrl(path) {
  return `${API_BASE}${path}`;
}

function parseJson(text) {
  if (!text) {
    return null;
  }

  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function errorFromResponse(status, data, fallbackMessage) {
  const code = data?.error?.code || 'api_error';
  const message = data?.error?.message || fallbackMessage;
  return new AdminDocumentsApiError(message, code, status);
}

export async function getSessionAccessToken() {
  if (!isSupabaseConfigured || !supabase) {
    throw new AdminDocumentsApiError(
      'Administrator sign-in is not configured for this site.',
      'auth_not_configured',
      503,
    );
  }

  const { data, error } = await supabase.auth.getSession();
  const token = data?.session?.access_token;

  if (error || !token) {
    throw new AdminDocumentsApiError(
      'Your session has ended. Sign in again as an administrator.',
      'session_required',
      401,
    );
  }

  return token;
}

export async function fetchIndexedDocuments(token) {
  if (!token) {
    throw new AdminDocumentsApiError(
      'Sign in as an administrator to view documents.',
      'admin_auth_required',
      401,
    );
  }

  const controller = new AbortController();
  const timer = globalThis.setTimeout(
    () => controller.abort(),
    REQUEST_TIMEOUT_MS,
  );

  try {
    const response = await fetch(apiUrl('/api/documents'), {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
      signal: controller.signal,
    });
    const data = parseJson(await response.text());

    if (!response.ok) {
      throw errorFromResponse(
        response.status,
        data,
        'Could not load indexed documents. Try again.',
      );
    }

    if (
      !data ||
      typeof data !== 'object' ||
      !Array.isArray(data.documents)
    ) {
      throw new AdminDocumentsApiError(
        'The document service returned an unexpected response.',
        'invalid_response',
        response.status,
      );
    }

    return data;
  } catch (error) {
    if (error instanceof AdminDocumentsApiError) {
      throw error;
    }
    if (error?.name === 'AbortError') {
      throw new AdminDocumentsApiError(
        'The document list took too long to load. Try again.',
        'timeout',
      );
    }
    throw new AdminDocumentsApiError(
      'Could not reach the AI backend. Check that the Flask backend is running and that the API address is configured.',
      'network_error',
    );
  } finally {
    globalThis.clearTimeout(timer);
  }
}

export function uploadDocument(
  token,
  { file, fields },
  { onProgress } = {},
) {
  if (!token) {
    return Promise.reject(
      new AdminDocumentsApiError(
        'Sign in as an administrator to upload documents.',
        'admin_auth_required',
        401,
      ),
    );
  }

  if (!file) {
    return Promise.reject(
      new AdminDocumentsApiError(
        'Choose a PDF file to upload.',
        'missing_file',
        400,
      ),
    );
  }

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const formData = new FormData();

    formData.append('file', file, file.name);
    for (const [name, value] of Object.entries(fields || {})) {
      if (value !== undefined && value !== null && String(value).trim() !== '') {
        formData.append(name, String(value).trim());
      }
    }

    xhr.open('POST', apiUrl('/api/documents/upload'));
    xhr.setRequestHeader('Accept', 'application/json');
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.timeout = UPLOAD_TIMEOUT_MS;

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        const percent = Math.min(
          100,
          Math.round((event.loaded / event.total) * 100),
        );
        onProgress?.(percent);
      }
    };

    xhr.upload.onload = () => {
      onProgress?.(100);
    };

    xhr.onload = () => {
      const data = parseJson(xhr.responseText);

      if (xhr.status >= 200 && xhr.status < 300) {
        if (!data || typeof data !== 'object' || !data.document) {
          reject(
            new AdminDocumentsApiError(
              'The document service returned an unexpected response.',
              'invalid_response',
              xhr.status,
            ),
          );
          return;
        }
        resolve(data);
        return;
      }

      reject(
        errorFromResponse(
          xhr.status,
          data,
          'The PDF could not be uploaded. Try again.',
        ),
      );
    };

    xhr.onerror = () => {
      reject(
        new AdminDocumentsApiError(
          'Could not reach the AI backend. Check that the Flask backend is running and that the API address is configured.',
          'network_error',
        ),
      );
    };

    xhr.ontimeout = () => {
      reject(
        new AdminDocumentsApiError(
          'The upload is taking too long. The file may still be indexing. Refresh the document list before you try again.',
          'timeout',
        ),
      );
    };

    xhr.onabort = () => {
      reject(
        new AdminDocumentsApiError(
          'The upload was cancelled. Try again.',
          'upload_aborted',
        ),
      );
    };

    xhr.send(formData);
  });
}
