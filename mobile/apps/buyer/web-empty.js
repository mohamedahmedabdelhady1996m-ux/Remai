// Stands in for the parts of supabase-js the customer's web app doesn't use (see metro.config.js).
export class RealtimeClient { setAuth() { return Promise.resolve(); } getChannels() { return []; } }
export class StorageClient {}
export class StorageApiError extends Error {}
