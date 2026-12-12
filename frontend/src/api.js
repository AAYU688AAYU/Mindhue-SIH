export const API_URL_ORIGIN = import.meta.env.VITE_API_URL ? import.meta.env.VITE_API_URL.replace(/\/$/, '') : '';
export const API_BASE_URL = `${API_URL_ORIGIN}/api`;

export const getMediaUrl = (url) => {
  if (!url) return null;
  if (typeof url !== 'string') return url;

  if (url.startsWith('http://') || url.startsWith('https://')) {
    if (API_URL_ORIGIN && (url.includes('127.0.0.1:8000') || url.includes('localhost:8000'))) {
      return url.replace(/^https?:\/\/(127\.0\.0\.1|localhost):8000/, API_URL_ORIGIN);
    }
    return url;
  }

  const cleanPath = url.startsWith('/') ? url : `/${url}`;
  return API_URL_ORIGIN ? `${API_URL_ORIGIN}${cleanPath}` : cleanPath;
};

function formatApiError(data, fallback) {
  if (!data || typeof data !== 'object') return fallback;
  if (data.error) return data.error;
  if (data.errors) return Object.values(data.errors).flat().join(', ');
  const keys = Object.keys(data);
  if (keys.length > 0) {
    return Object.entries(data)
      .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
      .join(' | ');
  }
  return fallback;
}

async function request(path, options = {}, fallbackError = 'Request failed') {
  const res = await fetch(`${API_BASE_URL}${path}`, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(formatApiError(data, fallbackError));
  return data;
}

function jsonPost(path, body, fallbackError) {
  return request(
    path,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
    fallbackError
  );
}

export const apiClient = {
  loginHospital(identifier, password) {
    const isEmail = typeof identifier === 'string' && identifier.includes('@');
    const payload = isEmail
      ? { email: identifier.trim(), password }
      : { hospital_id: identifier.trim(), identifier: identifier.trim(), password };
    return jsonPost('/auth/login/', payload, 'Failed to authenticate medical credentials');
  },

  loginWithGoogle(googleData) {
    return jsonPost('/auth/google/', googleData, 'Google authentication failed');
  },

  forgotPassword(email) {
    return jsonPost('/auth/forgot-password/', { email: email.trim() }, 'Failed to dispatch clinical reset code');
  },

  resetPassword({ email, token, new_password }) {
    return jsonPost(
      '/auth/reset-password/',
      { email: email.trim(), token: token.trim(), new_password },
      'Failed to reset clinical password'
    );
  },

  registerHospital(hospitalData) {
    return jsonPost('/auth/register/', hospitalData, 'Registration failed');
  },

  getHospitalMe(token) {
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    return request('/auth/me/', { headers }, 'Session invalid');
  },

  async getCenters() {
    const data = await request('/centers/', {}, 'Failed to fetch centers');
    return data.results || data;
  },

  async getPatients(search = '') {
    const path = search ? `/patients/?search=${encodeURIComponent(search)}` : '/patients/';
    const data = await request(path, {}, 'Failed to fetch patients');
    return data.results || data;
  },

  createPatient(patientData) {
    return jsonPost('/patients/', patientData, 'Failed to create patient');
  },

  async getScreenings() {
    const data = await request('/screenings/', {}, 'Failed to fetch screening sessions');
    return data.results || data;
  },

  getScreeningDetail(id) {
    return request(`/screenings/${id}/`, {}, 'Failed to fetch screening detail');
  },

  createScreeningSession(sessionData) {
    return jsonPost('/screenings/', sessionData, 'Failed to create screening session');
  },

  uploadRetinalImage(sessionId, formData) {
    return request(
      `/screenings/${sessionId}/upload_image/`,
      { method: 'POST', body: formData },
      'Failed to upload retinal image'
    );
  },

  validateSession(sessionId, validationData) {
    return jsonPost(`/screenings/${sessionId}/validate_session/`, validationData, 'Failed to validate session');
  },

  getAnalyticsOverview() {
    return request('/analytics/overview/', {}, 'Failed to fetch analytics');
  },

  runSimulation(params) {
    return jsonPost('/simulation/run/', params, 'Failed to run simulation');
  },

  seedBenchmark() {
    return jsonPost('/seed-benchmark/', {}, 'Failed to seed benchmark cases');
  },
};

