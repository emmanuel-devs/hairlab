/**
 * HAIRLAB API client foundation.
 *
 * Set EXPO_PUBLIC_HAIRLAB_API_URL in your Expo environment.
 * The API never receives a portrait unless the user explicitly opts in.
 */

export type FaceEstimate = {
  face_shape: string | null;
  visible_hair_length: string | null;
  visible_hair_texture: string | null;
  confidence: number;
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

export type TryOnResponse = {
  status: string;
  notice: string;
  hairstyle_id: string;
  result_image_url: string | null;
};

const API_URL = process.env.EXPO_PUBLIC_HAIRLAB_API_URL?.replace(/\/$/, '');

export class HairlabApiError extends Error {
  constructor(message: string, public readonly code?: string, public readonly status?: number) {
    super(message);
    this.name = 'HairlabApiError';
  }
}

function requireApiUrl(): string {
  if (!API_URL) {
    throw new HairlabApiError('The HAIRLAB API URL has not been configured.');
  }
  return API_URL;
}

async function parseResponse<T>(response: Response): Promise<T> {
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = payload?.detail;
    throw new HairlabApiError(
      detail?.message ?? 'Something went wrong. Please try again.',
      detail?.code,
      response.status,
    );
  }
  return payload as T;
}

export async function analyzePhoto(uri: string, consentGiven: boolean): Promise<AnalysisResponse> {
  if (!consentGiven) {
    throw new HairlabApiError('Please give permission before sending your photo.', 'CONSENT_REQUIRED');
  }

  const form = new FormData();
  form.append('processing_consent', 'true');
  form.append('photo', {
    uri,
    name: 'hairlab-portrait.jpg',
    type: 'image/jpeg',
  } as unknown as Blob);

  const response = await fetch(`${requireApiUrl()}/v1/analyze`, {
    method: 'POST',
    body: form,
  });
  return parseResponse<AnalysisResponse>(response);
}

export async function tryOnHairstyle(
  uri: string,
  hairstyleId: string,
  consentGiven: boolean,
): Promise<TryOnResponse> {
  if (!consentGiven) {
    throw new HairlabApiError('Please give permission before sending your photo.', 'CONSENT_REQUIRED');
  }

  const form = new FormData();
  form.append('processing_consent', 'true');
  form.append('hairstyle_id', hairstyleId);
  form.append('photo', {
    uri,
    name: 'hairlab-portrait.jpg',
    type: 'image/jpeg',
  } as unknown as Blob);

  const response = await fetch(`${requireApiUrl()}/v1/try-on`, {
    method: 'POST',
    body: form,
  });
  return parseResponse<TryOnResponse>(response);
}
