---
name: launch-quality-check
description: Perform a final pre-launch quality review of a landing page or marketing website, including responsive behavior, accessibility, SEO, performance, links, forms and build status.
---

# Launch Quality Check

Act as a release-quality reviewer. Be evidence-based.

## Checks
1. Run project build and available lint/typecheck/tests.
2. Check routes, navigation, CTA destinations, forms and error/success states.
3. Inspect responsive behavior at desktop, tablet and mobile widths when browser tooling is available.
4. Check semantic landmarks, heading order, labels, keyboard access, focus visibility, contrast and reduced motion.
5. Check page title, meta description, canonical URL if configured, Open Graph metadata, favicon and robots/sitemap where relevant.
6. Check image dimensions, alt text, lazy loading and layout shifts.
7. Check console errors and failed network requests if browser tooling exposes them.
8. Confirm all claims, testimonials, logos, metrics and legal statements have a supplied source or are flagged for verification.
9. Check privacy/cookie/analytics behavior; do not add tracking or consent mechanisms without user approval.
10. Report pass/fail/not checked for every category.

## Rules
- Never mark a check as passed if it was not run.
- Distinguish technical checks from visual inspection and real user testing.
- Do not deploy or publish without explicit approval.
