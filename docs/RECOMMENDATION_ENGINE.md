# HAIRLAB recommendation engine

## What is implemented

The first deterministic recommendation engine ranks a small starter catalogue
using preferences users can state directly: style range, preferred length,
maintenance level and style goals. It returns short reasons with each result.

A separate geometry module can calculate proportions from normalized face
landmarks and return a cautious broad estimate. It does not detect a face and
is not wired to the photo endpoint. A landmark detector and representative
validation are required before using those estimates on user portraits.

## Product rule

Do not tell someone a hairstyle is unsuitable because of their face shape.
Recommendations are suggestions, not restrictions. Let users browse beyond
the ranked list and correct any assumptions.

## Next work

- Expand the catalogue across hair textures, lengths, protective styles and
  culturally varied styling options.
- Add user-entered hair goals and styling preferences to the mobile experience.
- Integrate and validate a face-landmark detector.
- Evaluate ranking quality with opt-in user feedback rather than relying only
  on heuristic rules.
