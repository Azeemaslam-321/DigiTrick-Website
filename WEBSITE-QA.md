# Digi Trick website QA

Audit date: 13 December 2026. Workspace only; no production deployment.

## Coverage

- Opened all 44 website HTML pages, including the archived routes and Corporate Training, plus the authenticated jobs demo screen.
- Captured 135 screenshots at 1440 x 1000, 768 x 1024 and 390 x 844. Before and after evidence is in `tmp/site-audit-before` and `tmp/site-audit-final`. The final directory contains full-page captures, nine overview sheets and the browser audit JSON. The nested archive contains assets, not a second set of HTML pages.
- Compared header/footer, buttons, page hierarchy, imagery, forms and card alignment. Checked 112 local links and fragments with no failures. The final Chromium scan found no page-wide overflow, missing visible form labels, duplicate IDs, uncaught JavaScript exceptions, or broken local image requests at the audited sizes.
- Ran 48 local Apache HTTPS checks, including all 30 sitemap URLs, canonical URLs, legacy redirects, retired URLs and training aliases. Checked metadata and verified the portfolio endpoints returned HTTP 200 at audit time.
- Ran 13 browser workflows covering mobile navigation, FAQ controls, blog links, downloads, contact and student WhatsApp handoff, the three business enquiry forms, and the demo jobs flow from listing to application and resume review.
- Ran 16 PHP checks. The real PHP mail path produced both Request Talent and Trainer Quote emails to the expected address in a loopback SMTP capture, including the syllabus attachment. Validation and failure responses were also tested; no external mail or message was sent.

## Fixes

- Matched primary and outline buttons to the shared palette, improved the heading visibility on first paint, reduced large mobile hero gaps and aligned job-card actions.
- Added form labels, named icon controls, keyboard FAQ controls, skip navigation and reduced-motion support.
- Replaced placeholder blog posts and mock interactions with three substantive guides, aligned service support content, and gave retired content safe local fallback pages.
- Fixed the slashless Corporate Training redirect loop by testing with real Apache. Retired the unused email contact endpoint and aligned WhatsApp links and truthful handoff text with the requested destination.
- Made local-only jobs storage explicit and improved validation, error handling and safe rendering for applicant and job content.
- Updated the HTML and PDF versions of the brochure and poster to match active services. Regenerated and visually checked all four PDF pages.

## Not verified

- Hostinger production behavior, live delivery to the company inbox, Google Apps Script and Sheets, and actual WhatsApp delivery require authorized staging or account access. External messages were not sent during this audit.
- Google Search Console submission, indexing and rankings were not checked. LinkedIn blocked automated access; the Google Maps embed and final third-party font rendering were not verified in the offline screenshot run.
- The jobs admin and application flow are still a browser-only demo. There is no server-side authentication, shared applicant storage, or applicant email delivery. Do not use it to collect real resumes.
- Chromium viewport testing and accessibility checks are not substitutes for Safari, Firefox, real-device or screen-reader testing.

## Repeat locally

```powershell
node scripts/sync-site-layout.cjs --check
node scripts/sync-site-seo.cjs --check
node scripts/audit-site.cjs tmp/site-audit-final
node scripts/audit-apache.cjs
node scripts/audit-php.cjs
& scripts/audit-contact-sheets.ps1 -Directory (Resolve-Path tmp/site-audit-final)
```
