# Digi Trick Hostinger release

The production ZIP contains the website files, including `.htaccess`, at the archive root. Upload the ZIP itself, not the repository. The QA reports, sources used to generate the package, temporary files, archived duplicate tree and browser-only Jobs demo are not included.

## Upload

1. Download a backup of the current website and retain its existing configuration. Confirm the target is the PHP/HTML site for `digitrick.in`, not another site's document root.
2. In hPanel, open Websites > Manage site > File Manager. Upload the release ZIP and [extract it](https://www.hostinger.com/support/1583613-how-to-extract-archives-using-the-file-manager/) so `index.html`, `.htaccess`, `training-enquiry.php` and `assets` sit directly in that site's `public_html`. Extraction into a live document root publishes the files. Review existing host-specific access and mail environment configuration before replacing `.htaccess`. Remove the uploaded ZIP from the web root afterwards.
3. Use [PHP 8.3 or newer](https://www.hostinger.com/support/1575755-how-to-change-the-php-version-of-your-hostinger-hosting-plan/) with Fileinfo enabled and upload limits above 2 MB. The package expects HTTPS on the production domain. Use a staging vhost with equivalent HTTPS rules for previewing it; the current HTTP-to-HTTPS rule canonicalizes to `digitrick.in`.
4. The release points `/apply.html` to Careers and retires `/jobs-admin.html`. If those demo files or the old `assets/js/jobs-data.js` are already on the server, remove those three files after backing up; extracting a ZIP over existing files does not remove them. The local demo remains in the workspace for development.

## Verify before announcing launch

- Open Home, Services, Corporate Training and Careers on desktop and mobile. Confirm the existing Services and brochure links work and sitemap.xml opens.
- Use synthetic information in **Request Talent**, **Trainer Quote** (with a small test PDF) and **Plan a College Programme**. Verify success on the page **and** receipt in `Info@digitrick.in`. A successful PHP mail handoff does not prove inbox delivery. Check Spam if needed.
- Direct mail uses `no-reply@digitrick.in` as the sender and requires outbound PHP mail. Hostinger [limits unauthenticated PHP mail](https://www.hostinger.com/support/11393648-php-mail-limitation-explained-how-to-improve-email-delivery-with-smtp/). For Google Sheets and the sourcing inbox, configure the private Apps Script integration in [corporate-training/SETUP.md](corporate-training/SETUP.md) using server-side environment values. Do not include secrets in public files or the ZIP.
- Check the contact form opens WhatsApp with the full enquiry without exposing a phone number on the page. Search Console sitemap submission can be done once the final site is live.

To rebuild the release locally, run `pwsh -File scripts/package-hostinger.ps1 -Version YYYY-MM-DD`.
