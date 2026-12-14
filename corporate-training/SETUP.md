# Corporate training enquiries

The forms submit to the same-origin PHP endpoint. With the Google integration configured, the script records the enquiry before sending email and the website confirms success after both steps return successfully. Request Talent, Trainer Quote and Plan a College Programme can also send directly to `Info@digitrick.in` through PHP mail when both Google environment variables are unset. This option needs the host to support outbound mail from `no-reply@digitrick.in`. It sends to the company inbox only. Use the Google integration for the sourcing inbox and Sheet copy.

## Google and hosting

1. Use a company Google account with access to a private enquiry spreadsheet and a private Drive folder for syllabus attachments. Share both only with the people who handle enquiries.
2. Create an Apps Script project and add the contents of `scripts/training-enquiry-apps-script.gs`. Set these script properties in Project Settings.

   - `SPREADSHEET_ID` is the company spreadsheet ID. The script creates the `Training Enquiries` tab.
   - `SYLLABUS_FOLDER_ID` is the private Drive folder ID.
   - `SOURCING_EMAIL` is the approved sourcing team inbox. Use commas for multiple addresses.
   - `SHARED_TOKEN` is a strong random secret generated for this integration.

3. Deploy as a web app that executes as its company owner. Enable access for the PHP server using the deployment's “Anyone” option and authorize the Sheet, Drive and Mail services. The script checks the shared token before accepting requests. If Workspace policy disallows this deployment type, an authenticated integration is needed.
4. Set `TRAINING_APPS_SCRIPT_URL` to the deployment's `/exec` URL and `TRAINING_APPS_SCRIPT_TOKEN` to the same secret in the PHP server environment. Keep both out of the repository and frontend. PHP needs cURL, Fileinfo and a request limit above 2 MB for attachments.
5. Submit one synthetic enquiry through each form after deployment. Verify the row and email in both approved inboxes. The sheet marks saved rows as `Pending` until email is handed off. Retrying the same submission reuses its request ID. Redeploy an existing Apps Script project when updating the forms. New columns are appended to the existing sheet.

Deployment steps are documented in [Google Apps Script web apps](https://developers.google.com/apps-script/guides/web).

## Approved training content

Add real photos and captions, approved case studies with measured results, and consenting trainer profiles in `assets/js/training-content.js`. Photo entries use `image`, `alt` and `caption`. Case entries use `title`, `Challenge`, `What we did` and `Result`. Trainer entries use `image`, `name`, `technology`, `experience` and an optional `video` URL. Image paths are relative to the website root. Replace the provisional counts in `index.html` and `corporate-training/index.html` once confirmed.
