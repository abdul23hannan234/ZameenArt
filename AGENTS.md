# Project context

## App
- This is a React Native app built with Expo.
- Supabase provides authentication, database tables, storage, and Edge Functions.
- Main app screens live in `app/Screens`; shared helpers live in `app/utils`.
- AI architectural image generation is requested from `app/utils/generateDesignImage.js` and handled by `supabase/functions/generate-design-image/index.ts`.

## Data and ownership
- AI-generated designs are stored in `public.ai_generated_designs` and belong to the signed-in user through `user_id`.
- Generated image files live in the private `ai-designs` Supabase Storage bucket, under a folder named for the user's UUID.
- Template designs come from `public.templates` and `public.template_images`.
- User template bookmarks use `public.user_saved_template_designs`, scoped by `user_id`; the migration is `supabase/user-saved-template-designs.sql`.

## Design behavior
- The AI design form should submit once and return the complete design set together.
- Limit each authenticated user to two AI design-generation requests in any rolling 24-hour period. Each accepted request returns the full three-image set; reject a third request until quota becomes available.
- Generate one floor-plan image. Include separate, clearly labeled plan panels for each requested floor; for a two-floor home, show ground and first floor side by side in the same image.
- Generate one interior image as a clean multi-room collage representing the requested house rooms.
- Generate one separate exterior image of the complete house.
- Follow room counts, plot area, budget, and the user's brief. Do not invent extra floors when none are requested; default to a single floor.
- Place each washroom at the back of and directly attached to its associated room. Never place a washroom with, inside, beside, or directly attached to the kitchen.
- Match the design's layout complexity, facade, and finishes to the stated budget. For constrained budgets, prioritize compact practical planning, standard economical materials, simple facades, and minimal decoration; avoid luxury finishes.
- For generous budgets, allow contemporary premium finishes, larger glazing where practical, refined lighting, and a more detailed modern facade while keeping the layout practical and within the stated requirements.
- Save all generated images against the same design record and show them together in the generated-design viewer.
- Saving a template bookmarks all its images. Save must not open the system share sheet. Share and download remain separate actions.

## Implementation notes
- Keep database access scoped to the authenticated user and preserve row-level security.
- When adding a database field or table, include a matching SQL migration in `supabase/` and state when it must be run.
- Do not put secrets in app code; use Supabase Edge Function secrets for external API keys.
