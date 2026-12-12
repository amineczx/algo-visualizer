/**
 * Production build: the API is served under the same origin (nginx proxies /api to the back end),
 * so no CORS and no hard-coded host.
 */
export const environment = {
  production: true,
  apiUrl: '/api',
};
