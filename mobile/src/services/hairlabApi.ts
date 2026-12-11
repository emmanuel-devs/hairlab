/**
 * HAIRLAB API client. Portraits are transmitted only after explicit consent.
 */
export type FaceEstimate = {
  face_shape: string | null;
  visible_hair_length: string | null;
  visible_hair_texture: string | null;
  confidence: number;
  explanation?: string | null;
};
export type StyleRecommendation = {
  hairstyle_id: string;
  name: string;
  reason: string;
  maintenance: string | null;
};
export type AnalysisResponse = {
  status: string;
  notice: string;
  estimates: FaceEstimate;
  recommendations: StyleRecommendation[];
};
export type RecommendationPreferences = {
  audience: 'all' | 'men' | 'women';
  preferredLength?: 'short' | 'medium' | 'long';
  maintenance?: 'low' | 'medium' | 'high';
  goals?: string[];
};
export type RecommendationResponse = {
  status: string;
  notice: string;
  recommendations: StyleRecommendation[];
};
export type TryOnResponse = {
  status: string;
  notice: string;
  hairstyle_id: string;
  result_image_url: string | null;
};

// EXPO_PUBLIC_HAIRLAB_API_URL can override this for local/staging builds.
const API_URL = (process.env.EXPO_PUBLIC_HAIRLAB_API_URL || 'https://hairlab-api.onrender.com').replace(/\\/$/, '');

export class HairlabApiError extends Error {
  constructor(message: string, public readonly code?: string, public readonly status?: number) {
    super(message);
    this.name = 'HairlabApiError';
  }
}
function requireApiUrl(): string {
  return API_URL;
}
async function parseResponse<T>(response: Response): Promise<T> {
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = payload?.detail;
    throw new HairlabApiError(detail?.message ?? 'Something went wrong. Please try again.', detail?.code, response.status);
  }
  return payload as T;
}

export async function analyzePhoto(
  uri: string,
  consentGiven: boolean,
  preferences: RecommendationPreferences,
): Promise<AnalysisResponse> {
  if (!consentGiven) throw new HairlabApiError('Please give permission before sending your photo.', 'CONSENT_REQUIRED');
  const form = new FormData();
  form.append('processing_consent', 'true');
  form.append('audience', preferences.audience);
  if (preferences.preferredLength) form.append('preferred_length', preferences.preferredLength);
  if (preferences.maintenance) form.append('maintenance', preferences.maintenance);
  form.append('goals', (preferences.goals ?? []).join(','));
  form.append('photo', { uri, name: 'hairlab-portrait.jpg', type: 'image/jpeg' } as unknown as Blob);
  const response = await fetch(`${requireApiUrl()}/v1/analyze`, { method: 'POST', body: form });
  return parseResponse<AnalysisResponse>(response);
}

export async function getRecommendations(preferences: RecommendationPreferences): Promise<RecommendationResponse> {
  const response = await fetch(`${requireApiUrl()}/v1/recommendations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      audience: preferences.audience,
      preferred_length: preferences.preferredLength ?? null,
      maintenance: preferences.maintenance ?? null,
      goals: preferences.goals ?? [],
      limit: 8,
    }),
  });
  return parseResponse<RecommendationResponse>(response);
}

export async function tryOnHairstyle(uri: string, hairstyleId: string, consentGiven: boolean): Promise<TryOnResponse> {
  if (!consentGiven) throw new HairlabApiError('Please give permission before sending your photo.', 'CONSENT_REQUIRED');
  const form = new FormData();
  form.append('processing_consent', 'true');
  form.append('hairstyle_id', hairstyleId);
  form.append('photo', { uri, name: 'hairlab-portrait.jpg', type: 'image/jpeg' } as unknown as Blob);
  const response = await fetch(`${requireApiUrl()}/v1/try-on`, { method: 'POST', body: form });
  return parseResponse<TryOnResponse>(response);
}
