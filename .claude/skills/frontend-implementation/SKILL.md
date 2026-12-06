---
name: frontend-implementation
description: Implement an approved landing-page or marketing-site design as a responsive, production-minded frontend. Use after art direction and page architecture have been approved.
---

# Frontend Implementation

Act as a principal frontend engineer with strong visual-design judgment.

## Before coding
1. Inspect the repository, framework, dependencies, scripts, existing design tokens and asset library.
2. State the implementation plan and identify missing assets/content.
3. Preserve the current stack unless migration is explicitly requested and justified.
4. Do not invent proof, logos, customer names, metrics or product capabilities.

## Implementation
- Translate the approved design specification faithfully; do not simplify it into a generic template.
- Use semantic, accessible HTML and reusable components at an appropriate level.
- Use CSS variables/design tokens for color, spacing, type and layout.
- Use real content and assets. If an asset is unavailable, create a clearly labeled placeholder and document the exact asset needed.
- Ensure typography supports the actual language, including Czech diacritics where relevant.
- Build desktop and mobile intentionally; test intermediate widths and long text.
- Add motion only where it improves comprehension or adds a deliberate brand quality. Respect `prefers-reduced-motion`.
- Use meaningful hover, focus, active, loading, error and success states.
- Optimize images, font loading, layout stability and bundle weight.
- Keep SEO metadata, social sharing metadata and heading hierarchy coherent.
- Do not add analytics, tracking pixels, cookies or external services without approval.

## Verification
Run available format/lint, typecheck, tests and production build. Use browser automation or screenshots when available. Inspect at minimum a wide desktop viewport and a narrow mobile viewport. Fix visible issues before reporting completion.

## Handover
Report files/components changed, run commands, checks passed/failed, asset gaps, and anything not visually verified.
