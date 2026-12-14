<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function respond(int $status, string $message): void {
    http_response_code($status);
    echo json_encode(['ok' => $status === 200, 'message' => $message]);
    exit;
}

function input(string $field, int $limit, bool $required = false): string {
    $raw = $_POST[$field] ?? '';
    $value = is_string($raw) ? trim($raw) : '';
    $length = preg_match_all('/./us', $value);
    if (($required && $value === '') || !is_string($raw) || $length === false || $length > $limit) {
        respond(422, 'Check the required fields and keep your responses within the stated limits.');
    }
    return $value;
}

function choice(string $field, array $allowed, bool $required = true): string {
    $value = input($field, 100, $required);
    if ($value !== '' && !in_array($value, $allowed, true)) {
        respond(422, 'Choose one of the listed options.');
    }
    return $value;
}

function countField(string $field, bool $required = false): string {
    $value = input($field, 6, $required);
    if ($value !== '' && (!ctype_digit($value) || (int) $value < 1 || (int) $value > 100000)) {
        respond(422, 'Enter a whole number between 1 and 100,000.');
    }
    return $value;
}

function dateField(string $field): string {
    $value = input($field, 10);
    if ($value === '') return $value;
    $date = DateTimeImmutable::createFromFormat('!Y-m-d', $value);
    if (!$date || $date->format('Y-m-d') !== $value) respond(422, 'Enter a valid date.');
    return $value;
}

function phoneField(string $field, bool $required = false): string {
    $value = input($field, 25, $required);
    if ($value !== '' && (!preg_match('/^\+?[\d ().-]+$/D', $value) || !preg_match('/^\d{7,15}$/D', preg_replace('/\D/', '', $value)))) {
        respond(422, 'Enter valid contact numbers with 7 to 15 digits.');
    }
    return $value;
}

function websiteField(): string {
    $value = input('companyWebsite', 250);
    if ($value !== '' && (!filter_var($value, FILTER_VALIDATE_URL) || !in_array(strtolower(parse_url($value, PHP_URL_SCHEME) ?? ''), ['http', 'https'], true))) {
        respond(422, 'Enter a valid company website starting with https:// or http://.');
    }
    return $value;
}

function selections(string $field, array $allowed, string $message): string {
    $values = $_POST[$field] ?? [];
    if (!is_array($values) || !$values || count($values) > count($allowed)) respond(422, $message);
    foreach ($values as $value) {
        if (!in_array($value, $allowed, true)) respond(422, $message);
    }
    return implode(', ', array_unique($values));
}

function syllabusUpload(): ?array {
    $file = $_FILES['syllabus'] ?? null;
    if ($file === null || $file['error'] === UPLOAD_ERR_NO_FILE) return null;
    if ($file['error'] !== UPLOAD_ERR_OK || $file['size'] < 1 || $file['size'] > 2 * 1024 * 1024 || !is_uploaded_file($file['tmp_name'])) {
        respond(422, 'Upload a file up to 2 MB.');
    }
    $formats = [
        'pdf' => ['application/pdf', ['application/pdf']],
        'doc' => ['application/msword', ['application/msword', 'application/x-ole-storage', 'application/CDFV2']],
        'docx' => ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', ['application/vnd.openxmlformats-officedocument.wordprocessingml.document']],
        'xls' => ['application/vnd.ms-excel', ['application/vnd.ms-excel', 'application/x-ole-storage', 'application/CDFV2']],
        'xlsx' => ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']],
    ];
    $extension = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
    $contentType = (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
    if (!isset($formats[$extension]) || !in_array($contentType, $formats[$extension][1], true)) {
        respond(422, 'Choose a valid PDF, Word or Excel file.');
    }
    $bytes = file_get_contents($file['tmp_name']);
    if ($bytes === false) respond(500, 'We could not read the file. Please select it again.');
    $name = preg_replace('/[^a-zA-Z0-9_. -]/', '_', pathinfo($file['name'], PATHINFO_FILENAME));
    return [
        'name' => (substr($name, 0, 90) ?: 'syllabus') . '.' . $extension,
        'type' => $formats[$extension][0],
        'base64' => base64_encode($bytes),
    ];
}

function sendWebsiteEmail(string $form, string $requestId, array $fields, ?array $attachment): bool {
    $headers = [
        'From' => 'Digi Trick Consultancy <no-reply@digitrick.in>',
        'Reply-To' => $fields['Email'],
        'MIME-Version' => '1.0',
    ];
    $lines = ['New ' . $form . ' enquiry', 'Reference: ' . $requestId, ''];
    foreach ($fields as $label => $value) {
        if ($value !== '') $lines[] = $label . ': ' . str_replace(["\r\n", "\r", "\n"], "\r\n", $value);
    }
    $body = quoted_printable_encode(implode("\r\n", $lines));
    if ($attachment) {
        $boundary = 'digitrick-' . bin2hex(random_bytes(16));
        $headers['Content-Type'] = 'multipart/mixed; boundary="' . $boundary . '"';
        $body = "--$boundary\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: quoted-printable\r\n\r\n"
            . $body . "\r\n--$boundary\r\n"
            . 'Content-Type: ' . $attachment['type'] . "\r\n"
            . 'Content-Disposition: attachment; filename="' . $attachment['name'] . "\"\r\n"
            . "Content-Transfer-Encoding: base64\r\n\r\n"
            . chunk_split($attachment['base64']) . "--$boundary--\r\n";
    } else {
        $headers['Content-Type'] = 'text/plain; charset=UTF-8';
        $headers['Content-Transfer-Encoding'] = 'quoted-printable';
    }

    return function_exists('mail') && @mail('Info@digitrick.in', 'Digi Trick Consultancy | ' . $form, $body, $headers);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');
    respond(405, 'Submit an enquiry using the website form.');
}
if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 2300000) respond(413, 'Upload a file up to 2 MB.');
if (input('website', 250) !== '') respond(422, 'We could not accept this enquiry.');

$type = choice('formType', ['trainer', 'trainer_quote', 'talent', 'college']);
$isTrainer = in_array($type, ['trainer', 'trainer_quote'], true);
$name = input('name', 100, true);
$email = input('email', 254, true);
$phone = phoneField('phone', true);
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) respond(422, 'Enter a valid email address.');

if ($isTrainer) {
    $isQuote = $type === 'trainer_quote';
    $fields = [
        'Company name' => input('company', 150, true),
        'I am a' => choice('buyer', ['Company (end client)', 'Training company / vendor', 'College / University', 'Individual']),
        'Technology / topic' => input('topic', 160, true),
        'Training mode' => choice('mode', ['Onsite', 'Online', 'Hybrid']),
        'Location' => input('location', 150),
        'Expected start date' => dateField('startDate'),
        'Duration' => input('duration', 100),
        'Number of participants' => countField('participants', $isQuote),
    ];
    if ($isQuote) {
        $middleName = input('middleName', 100);
        $lastName = input('lastName', 100, true);
        $name = implode(' ', array_filter([$name, $middleName, $lastName], 'strlen'));
        $endDate = dateField('endDate');
        if ($endDate !== '' && $fields['Expected start date'] !== '' && $endDate < $fields['Expected start date']) {
            respond(422, 'The end date must be on or after the start date.');
        }
        if (in_array($fields['Training mode'], ['Onsite', 'Hybrid'], true) && $fields['Location'] === '') {
            respond(422, 'Enter the location for onsite or hybrid training.');
        }
        $fields += [
            'Designation' => input('designation', 100, true),
            'Alternate phone' => phoneField('alternatePhone'),
            'Company website' => websiteField(),
            'Department or industry' => input('domain', 150, true),
            'Training level' => choice('trainingLevel', ['Beginner', 'Intermediate', 'Advanced']),
            'Trainer experience' => choice('trainerExperience', ['2 to 5 years', '5 to 10 years', '10+ years']),
            'Expected end date' => $endDate,
            'Preferred time and time zone' => input('preferredTime', 100),
            'Hands-on lab required' => choice('labRequired', ['Yes', 'No', 'To be discussed']),
            'Lab provider' => choice('labProvider', ['Client', 'Trainer', 'To be discussed'], false),
            'Trainer to provide materials' => choice('materials', ['Yes', 'No']),
            'Post-training support or evaluation' => choice('followUp', ['Yes', 'No']),
            'Participant profile' => input('audience', 250, true),
            'Preferred language' => input('language', 100),
            'Budget range' => input('budget', 150),
            'Special requirements' => input('expectations', 1000),
            'Referral source' => input('referral', 150),
        ];
    }
} elseif ($type === 'talent') {
    $fields = [
        'Company name' => input('company', 150, true),
        'Designation' => input('designation', 100, true),
        'Alternate phone' => phoneField('alternatePhone'),
        'Company website' => websiteField(),
        'Address line 1' => input('addressLine1', 150, true),
        'Address line 2' => input('addressLine2', 150),
        'City' => input('city', 100, true),
        'State or province' => input('region', 100, true),
        'Postal code' => input('postalCode', 20, true),
        'Country' => input('country', 100, true),
        'Job title or role' => input('jobRole', 150, true),
        'Number of positions' => countField('positions', true),
        'Department or industry' => input('domain', 150, true),
        'Job type' => choice('jobType', ['Part-time', 'Full-time', 'Contract', 'Freelance']),
        'Employment type' => choice('employmentType', ['Permanent', 'Temporary']),
        'Work mode' => choice('workMode', ['Onsite', 'Online', 'Remote', 'Hybrid']),
        'Work location' => input('workLocation', 150, true),
        'Job description and responsibilities' => input('jobDescription', 2500, true),
        'Required skills and technologies' => input('skills', 1000, true),
        'Preferred experience' => selections('experience', ['Fresher', '1 to 3 years', '3 to 5 years', '5+ years'], 'Select at least one listed experience level.'),
        'Educational qualification' => input('qualification', 200),
        'Certifications' => input('certifications', 300),
        'Budget range' => input('budget', 150),
        'Contract duration' => input('contractDuration', 100),
        'Expected joining date' => dateField('joiningDate'),
        'Urgency or priority' => input('priority', 100),
        'Selection process' => input('selectionProcess', 1000),
        'Specific preferences' => input('preferences', 1000),
    ];
} else {
    $fields = [
        'Designation' => choice('designation', ['TPO', 'Dean', 'HOD', 'Director', 'Faculty', 'Other']),
        'Institution name' => input('institution', 150, true),
        'City' => input('city', 100, true),
        'Programme interest' => selections('programmes', ['Placement readiness', 'AI/ML', 'Java Full Stack', 'Python', 'DSA', 'Cloud/DevOps', 'Workshop', 'Other'], 'Select at least one listed programme.'),
        'Students per batch' => countField('batchSize'),
        'Preferred timing' => choice('timing', ['This semester', 'Next semester', 'Summer / winter break'], false),
        'Requested syllabus' => input('syllabusRequest', 150),
    ];
}

$fields = ['Name' => $name, 'Email' => $email, 'Phone / WhatsApp' => $phone] + $fields;
$fields['Additional details'] = input('details', 2500);
$attachment = $isTrainer ? syllabusUpload() : null;
$requestId = input('requestId', 36);
if ($requestId === '') $requestId = bin2hex(random_bytes(16));
if (!preg_match('/^[a-f0-9-]{32,36}$/D', $requestId)) respond(422, 'Refresh the page and try again.');

$endpoint = getenv('TRAINING_APPS_SCRIPT_URL');
$token = getenv('TRAINING_APPS_SCRIPT_TOKEN');
if (!$endpoint && !$token) {
    $form = match ($type) {
        'talent' => 'Request Talent',
        'trainer_quote' => 'Trainer Quote',
        'trainer' => 'Trainer Request',
        'college' => 'Plan a College Programme',
    };
    if (!sendWebsiteEmail($form, $requestId, $fields, $attachment)) {
        respond(503, 'Email delivery is currently unavailable. Please contact us on WhatsApp.');
    }
    respond(200, 'Thank you. Your enquiry was sent successfully. Our team will contact you within one working day.');
}
if (!$endpoint || !preg_match('~^https://script\.google\.com/macros/s/[a-zA-Z0-9_-]+/exec$~D', $endpoint) || !$token || !function_exists('curl_init')) {
    respond(503, 'Online submission is currently unavailable. Please contact us on WhatsApp.');
}

$payload = json_encode(['token' => $token, 'requestId' => $requestId, 'type' => $type, 'fields' => $fields, 'attachment' => $attachment], JSON_THROW_ON_ERROR);
$curl = curl_init($endpoint);
curl_setopt_array($curl, [
    CURLOPT_POST => true,
    CURLOPT_POSTFIELDS => $payload,
    CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_FOLLOWLOCATION => true,
    CURLOPT_MAXREDIRS => 2,
    CURLOPT_PROTOCOLS => CURLPROTO_HTTPS,
    CURLOPT_REDIR_PROTOCOLS => CURLPROTO_HTTPS,
    CURLOPT_CONNECTTIMEOUT => 8,
    CURLOPT_TIMEOUT => 30,
]);
$body = curl_exec($curl);
$status = curl_getinfo($curl, CURLINFO_HTTP_CODE);
curl_close($curl);
$result = is_string($body) ? json_decode($body, true) : null;

if ($status !== 200 || ($result['ok'] ?? false) !== true) {
    respond(502, 'We could not confirm delivery. Please retry the same enquiry or contact us on WhatsApp.');
}
respond(200, 'Thank you. Your enquiry was sent successfully. Our team will contact you within one working day.');
