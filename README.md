# HAIRLAB — Expo mobile starter

An interactive first prototype for an AI hairstyle discovery and virtual try-on app for men and women.

## Included
- React Native + Expo application shell
- Home, Explore, Try-on, Saved and Profile tabs
- Men / Women / All style filters
- Camera and photo-library selection with permission handling
- Style selection and saved-look interactions
- Clearly labelled sample analysis state
- Premium charcoal, ivory and champagne-gold visual system

## Run locally
1. Install Node.js LTS.
2. Run `npm install`.
3. Run `npx expo start`.
4. Open in Expo Go or an iOS / Android simulator.

## Prototype boundaries
This is a UI and interaction prototype. It does **not** yet perform real face-shape analysis, hair analysis, generative hairstyle try-on, authentication, cloud photo storage, subscriptions or production privacy controls. Analysis is deliberately labelled as a sample.

## Next engineering milestones
1. Add photo quality checks and explicit processing consent.
2. Implement a provider-independent AI service interface.
3. Add face landmarks and explainable recommendation scoring.
4. Integrate generative hairstyle rendering and identity-preservation evaluation.
5. Add Supabase authentication, database, storage, deletion and retention workflows.
6. Add subscriptions and analytics after validating the core experience.

## Product principles
- Treat face shape and hair attributes as estimates, not certainties.
- Preserve the user's face and identity; change the hairstyle only.
- Photos are private by default. Never use them for model training without separate explicit permission.
- Clearly distinguish real AI output from demo/sample content.