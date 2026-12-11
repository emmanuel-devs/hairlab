# HAIRLAB AI Engine — Implementation Plan

## Product objective

Given a user-authorised portrait and their preferences, HAIRLAB should:
1. Estimate visible face proportions and visible hair characteristics.
2. Explain uncertainty and allow user corrections.
3. Recommend hairstyles using compatibility, desired look, maintenance and growth goals.
4. Generate a realistic preview that changes hair only and preserves the person's identity.

## Non-negotiable quality requirements

- Preserve face shape, skin tone, eyes, nose, lips, expression, age appearance, facial hair, clothing, background and camera framing.
- Change only the requested hairstyle, including hairline and hair silhouette where appropriate.
- Do not infer sensitive traits or make unsupported claims about ethnicity, health or identity.
- Do not present face-shape or hair-texture estimates as definitive.
- Evaluate performance across skin tones, face shapes, hair textures, genders, protective styles and hair lengths.
- Reject or request another photo when the portrait is unsuitable.

## Proposed processing pipeline

1. **Consent and upload** — explicit, purpose-specific consent before transmission.
2. **Image quality gate** — validate format, size, resolution, blur, face visibility and lighting.
3. **Face geometry** — detect landmarks and derive explainable geometric proportions. Do not identify the person.
4. **Hair attributes** — estimate only what is visibly supported; expose uncertainty.
5. **Preference capture** — gender presentation preference if volunteered, length, maintenance, styling time, cultural/style preferences and growth goals.
6. **Recommendation ranking** — combine visible attributes with user preferences; explain why each look was suggested.
7. **Try-on generation** — use a provider adapter with explicit identity-preservation instructions and a structured output contract.
8. **Quality checks** — assess face consistency, hairstyle match, artifacts and output usability.
9. **Result delivery** — return preview and stylist instructions; do not retain source/result images longer than the user-authorised policy.

## Provider evaluation scorecard

Before selecting a provider, compare:
- Identity preservation (highest priority)
- Hairline and scalp realism
- Texture fidelity: coils, curls, waves, straight hair, locs, braids and protective styles
- Skin-tone consistency and representation
- Output resolution and controllability
- Latency and reliability
- Cost per successful generation
- Data retention, training use, region and deletion controls
- Commercial-use rights and contractual terms

Do not choose a provider based on a few attractive demo images. Build a consented, representative evaluation set and record failures as well as successes.

## Current implementation status

- API contracts: scaffolded.
- Upload size and image-format validation: scaffolded.
- Explicit processing-consent field: scaffolded.
- Provider abstraction: scaffolded.
- Real face analysis: not connected.
- Real generative try-on: not connected.
- Authentication, persistent storage, deletion and subscription: not connected.

The current API intentionally returns a clear not-configured response instead of pretending a sample result is real AI output.
