// The publishable key is meant to ship inside the app; access is decided by the database rules.
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? 'https://rejfxlxwcdvcqpdknrik.supabase.co';
export const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_KEY ?? 'sb_publishable_Fhcz_dpZveGCR8e_HRMRJA_dHQ4rMMC';
export const PHOTO_BUCKET = 'product-photos';
/** Photos of the sample products (images saved as "sample/<file>"). */
export const SAMPLE_PHOTOS = process.env.EXPO_PUBLIC_SAMPLE_PHOTOS ?? 'https://remai-demo.pages.dev/photos';
/** The clickable preview with sample products. */
export const DEMO = process.env.EXPO_PUBLIC_DEMO === '1';
/** Where the preview keeps a photo that was added in it. */
export const DEMO_PHOTO = 'remai-photo-';
