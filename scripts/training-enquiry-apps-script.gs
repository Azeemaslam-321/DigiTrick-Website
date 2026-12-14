const SHEET_NAME = "Training Enquiries";
const HEADERS = [
  "Request ID", "Received at", "Form", "Email status", "Name", "Email", "Phone / WhatsApp",
  "Company name", "I am a", "Technology / topic", "Training mode", "Location",
  "Expected start date", "Duration", "Number of participants", "Designation", "Institution name",
  "City", "Programme interest", "Students per batch", "Preferred timing", "Requested syllabus",
  "Additional details", "Syllabus filename", "Syllabus Drive link",
  "Alternate phone", "Company website", "Address line 1", "Address line 2", "State or province", "Postal code", "Country",
  "Department or industry", "Job title or role", "Number of positions", "Job type", "Employment type", "Work mode",
  "Work location", "Job description and responsibilities", "Required skills and technologies", "Preferred experience",
  "Educational qualification", "Certifications", "Budget range", "Contract duration", "Expected joining date",
  "Urgency or priority", "Selection process", "Specific preferences", "Training level", "Trainer experience",
  "Expected end date", "Preferred time and time zone", "Hands-on lab required", "Lab provider", "Trainer to provide materials",
  "Post-training support or evaluation", "Participant profile", "Preferred language", "Special requirements", "Referral source"
];
const FORM_NAMES = {
  trainer: "Request a Trainer",
  trainer_quote: "Trainer Quote",
  talent: "Request Talent",
  college: "Plan a College Programme"
};

function jsonResponse(ok) {
  return ContentService.createTextOutput(JSON.stringify({ ok })).setMimeType(ContentService.MimeType.JSON);
}

function sheetText(value) {
  const text = String(value ?? "");
  return /^[=+\-@\t\r\n]/.test(text) ? "'" + text : text;
}

function doPost(event) {
  const settings = PropertiesService.getScriptProperties();
  const token = settings.getProperty("SHARED_TOKEN");
  const sheetId = settings.getProperty("SPREADSHEET_ID");
  const sourcingInbox = settings.getProperty("SOURCING_EMAIL");
  const folderId = settings.getProperty("SYLLABUS_FOLDER_ID");
  if (!token || !sheetId || !sourcingInbox || !folderId) return jsonResponse(false);

  let request;
  try {
    request = JSON.parse(event.postData.contents);
  } catch {
    return jsonResponse(false);
  }
  if (request?.token !== token || !/^[a-f0-9-]{32,36}$/.test(request.requestId) ||
      !Object.hasOwn(FORM_NAMES, request.type) || !request.fields) {
    return jsonResponse(false);
  }

  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const spreadsheet = SpreadsheetApp.openById(sheetId);
    const sheet = spreadsheet.getSheetByName(SHEET_NAME) || spreadsheet.insertSheet(SHEET_NAME);
    if (sheet.getLastRow() === 0) {
      const columnsNeeded = HEADERS.length - sheet.getMaxColumns();
      if (columnsNeeded > 0) sheet.insertColumnsAfter(sheet.getMaxColumns(), columnsNeeded);
      sheet.appendRow(HEADERS);
      sheet.setFrozenRows(1);
    }
    const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    const missing = HEADERS.filter((label) => !headers.includes(label));
    if (missing.length) {
      const columnsNeeded = headers.length + missing.length - sheet.getMaxColumns();
      if (columnsNeeded > 0) sheet.insertColumnsAfter(sheet.getMaxColumns(), columnsNeeded);
      sheet.getRange(1, headers.length + 1, 1, missing.length).setValues([missing]);
      headers.push(...missing);
    }
    const referenceColumn = headers.indexOf("Request ID") + 1;
    const statusColumn = headers.indexOf("Email status") + 1;
    const lastRow = sheet.getLastRow();
    const existing = lastRow > 1
      ? sheet.getRange(2, referenceColumn, lastRow - 1, 1).createTextFinder(request.requestId).matchEntireCell(true).findNext()
      : null;
    const row = existing ? existing.getRow() : lastRow + 1;
    if (existing && sheet.getRange(row, statusColumn).getValue() === "Sent") return jsonResponse(true);

    const form = FORM_NAMES[request.type];
    const fields = request.fields;
    const file = request.attachment;
    let attachments = [];
    let fileUrl = "";
    if (file) {
      const folder = DriveApp.getFolderById(folderId);
      const storedName = request.requestId + "-" + file.name;
      const matches = folder.getFilesByName(storedName);
      const blob = Utilities.newBlob(Utilities.base64Decode(file.base64), file.type, file.name);
      const stored = matches.hasNext() ? matches.next() : folder.createFile(blob.copyBlob().setName(storedName));
      fileUrl = stored.getUrl();
      attachments = [blob];
    }

    if (!existing) {
      const record = {
        ...fields,
        "Request ID": request.requestId,
        "Received at": new Date(),
        "Form": form,
        "Email status": "Pending",
        "Syllabus filename": file?.name,
        "Syllabus Drive link": fileUrl
      };
      const values = headers.map((label) => label === "Received at" ? record[label] : sheetText(record[label]));
      sheet.getRange(row, 1, 1, values.length).setValues([values]);
      SpreadsheetApp.flush();
    }

    const details = Object.entries(fields).filter(([, value]) => value).map(([label, value]) => label + ": " + value);
    if (fileUrl) details.push("Syllabus stored in Drive: " + fileUrl);
    MailApp.sendEmail({
      to: ["Info@digitrick.in", ...sourcingInbox.split(",").map((email) => email.trim())].filter(Boolean).join(","),
      subject: "Digi Trick Consultancy | " + form,
      body: ["New " + form + " enquiry", "Reference: " + request.requestId, "", ...details].join("\n"),
      replyTo: fields.Email,
      attachments
    });
    sheet.getRange(row, statusColumn).setValue("Sent");
    SpreadsheetApp.flush();
    return jsonResponse(true);
  } catch (error) {
    console.error("Training enquiry delivery failed: " + error.name);
    return jsonResponse(false);
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}
