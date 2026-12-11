export const firebaseConfigured = Boolean(import.meta.env.VITE_FIREBASE_API_KEY && import.meta.env.VITE_FIREBASE_PROJECT_ID);

export async function loadBackend() {
  if (firebaseConfigured && !new URLSearchParams(location.search).has('demo')) {
    return (await import('./fire.js')).default;
  }
  return (await import('./demo.js')).default;
}
