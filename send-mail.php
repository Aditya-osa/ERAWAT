<?php
session_start();

// Detect AJAX / fetch requests
$is_ajax = (
    !empty($_SERVER['HTTP_X_REQUESTED_WITH']) &&
    strtolower($_SERVER['HTTP_X_REQUESTED_WITH']) === 'xmlhttprequest'
);

function respond_error($message, $is_ajax) {
    if ($is_ajax) {
        http_response_code(400);
        header('Content-Type: application/json; charset=UTF-8');
        echo json_encode(['ok' => false, 'error' => $message]);
        exit;
    }
    $safe = json_encode($message);
    echo "<script>alert($safe); history.back();</script>";
    exit;
}

// Allow only POST requests
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Location: index.html');
    exit;
}

// Email configuration (update $to / $from if needed)
$to   = 'info@erawatgroup.com';
$from = 'noreply@erawatgroup.com';

// Form type label
$form_type = trim($_POST['form_type'] ?? 'Website Inquiry');
$form_type_safe = htmlspecialchars($form_type, ENT_QUOTES, 'UTF-8');

// Helper to flatten scalar or array POST values safely
function post_text($key) {
    if (!isset($_POST[$key])) return '';
    $val = $_POST[$key];
    if (is_array($val)) {
        $clean = array_filter(array_map('trim', $val), function ($v) { return $v !== ''; });
        return implode(', ', $clean);
    }
    return trim((string)$val);
}

// Common fields
$name  = post_text('name');
$email = post_text('email');
$phone = post_text('phone');

// Validate required fields
if ($name === '' || $email === '') {
    respond_error('Please fill in all required fields (Name and Email).', $is_ajax);
}

// Validate email
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    respond_error('Please enter a valid email address.', $is_ajax);
}

// Prevent email header injection in Reply-To
$safe_reply_to = str_replace(["\r", "\n"], '', $email);

// Friendly field labels for the HTML email table
$label_map = [
    'name'          => 'Full Name',
    'company'       => 'Company Name',
    'email'         => 'Email Address',
    'phone'         => 'Phone Number',
    'country'       => 'Country',
    'city'          => 'City',
    'website'       => 'Website',
    'department'    => 'Department',
    'subject'       => 'Subject',
    'position'      => 'Position',
    'experience'    => 'Experience',
    'capsule_type'  => 'Capsule Type',
    'capsule_size'  => 'Capsule Size',
    'gelatin_size'  => 'Gelatin Sizes',
    'gelatin_sizes' => 'Gelatin Sizes',
    'hpmc_size'     => 'HPMC Sizes',
    'hpmc_sizes'    => 'HPMC Sizes',
    'filling_speed' => 'Filling Speed / Machine',
    'machine'       => 'Machine Model',
    'quantity'      => 'Quantity',
    'message'       => 'Message',
];

$skip_keys = ['form_type', 'recaptcha', 'g-recaptcha-response', 'csrf_token'];

$rows_html = '';
$added_any = false;

// Collect submitted fields dynamically so every form works automatically
foreach ($_POST as $key => $raw_val) {
    if (in_array($key, $skip_keys, true)) continue;
    $value = post_text($key);
    if ($value === '') continue;

    $label = $label_map[$key] ?? ucwords(str_replace(['_', '-'], ' ', $key));
    $safe_label = htmlspecialchars($label, ENT_QUOTES, 'UTF-8');
    $safe_val   = nl2br(htmlspecialchars($value, ENT_QUOTES, 'UTF-8'));

    $rows_html .= '
        <tr>
            <td style="border:1px solid #e2e8f0; width:35%; background:#f8fafc; color:#1C552C; font-weight:600;">
                ' . $safe_label . '
            </td>
            <td style="border:1px solid #e2e8f0; color:#1e293b;">
                ' . $safe_val . '
            </td>
        </tr>';
    $added_any = true;
}

if (!$added_any) {
    respond_error('No form data received. Please try again.', $is_ajax);
}

// Handle optional resume / file attachment (careers & job apply forms)
$attachment = null;
$allowed_ext = ['pdf', 'doc', 'docx'];
$max_size = 5 * 1024 * 1024; // 5 MB

foreach ($_FILES as $file_key => $file) {
    if (!isset($file['error']) || $file['error'] === UPLOAD_ERR_NO_FILE) continue;
    if ($file['error'] !== UPLOAD_ERR_OK) {
        respond_error('File upload failed. Please try again.', $is_ajax);
    }
    if ($file['size'] > $max_size) {
        respond_error('Uploaded file must be 5 MB or smaller.', $is_ajax);
    }
    $orig_name = basename($file['name']);
    $ext = strtolower(pathinfo($orig_name, PATHINFO_EXTENSION));
    if (!in_array($ext, $allowed_ext, true)) {
        respond_error('Allowed file formats: PDF, DOC, DOCX.', $is_ajax);
    }
    $attachment = [
        'name' => $orig_name,
        'tmp'  => $file['tmp_name'],
        'type' => $file['type'] ?: 'application/octet-stream',
    ];
    $rows_html .= '
        <tr>
            <td style="border:1px solid #e2e8f0; width:35%; background:#f8fafc; color:#1C552C; font-weight:600;">
                Attachment
            </td>
            <td style="border:1px solid #e2e8f0; color:#1e293b;">
                ' . htmlspecialchars($orig_name, ENT_QUOTES, 'UTF-8') . '
            </td>
        </tr>';
    break;
}

$subject = 'Erawat Pharma - New ' . $form_type;

// HTML email body
$html_body = '
<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>' . htmlspecialchars($subject, ENT_QUOTES, 'UTF-8') . '</title>
</head>
<body style="margin:0; padding:20px; background:#f5f7f5; font-family:Arial,sans-serif;">
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:620px; margin:auto; background:#ffffff; border:1px solid #e2e8f0; border-radius:8px; overflow:hidden;">
        <tr>
            <td align="center" style="padding:22px; background:#ffffff; border-bottom:3px solid #f36f0b;">
                <span style="font-size:22px; font-weight:700; color:#1C552C;">Erawat Pharma Limited</span>
            </td>
        </tr>
        <tr>
            <td style="background:#1C552C; padding:18px 24px; color:#ffffff;">
                <h2 style="margin:0; font-size:20px;">New ' . $form_type_safe . '</h2>
            </td>
        </tr>
        <tr>
            <td style="padding:24px; color:#1e293b; font-size:14px; line-height:22px;">
                <p style="margin-top:0;">Hello Admin,</p>
                <p>A visitor has submitted a new <strong>' . $form_type_safe . '</strong> through the Erawat Pharma website.</p>
                <p><strong>Submitted Details:</strong></p>
                <table width="100%" cellpadding="10" cellspacing="0" style="border-collapse:collapse; font-size:14px;">
                    ' . $rows_html . '
                </table>
                <p style="margin-top:24px;">Regards,<br>
                    <strong>Erawat Pharma Website Form</strong>
                </p>
            </td>
        </tr>
        <tr>
            <td align="center" style="padding:14px; background:#f5f7f5; color:#64748b; font-size:12px;">
                &copy; ' . date('Y') . ' Erawat Pharma Limited. All Rights Reserved.
            </td>
        </tr>
    </table>
</body>
</html>
';

// Build headers & body (with optional MIME attachment)
$headers  = "MIME-Version: 1.0\r\n";
$headers .= "From: Erawat Pharma Website <" . $from . ">\r\n";
$headers .= "Reply-To: " . $safe_reply_to . "\r\n";
$headers .= "X-Mailer: PHP/" . phpversion() . "\r\n";

if ($attachment && is_uploaded_file($attachment['tmp'])) {
    $boundary = '==Erawat_' . md5(uniqid((string)time(), true));
    $headers .= "Content-Type: multipart/mixed; boundary=\"" . $boundary . "\"\r\n";

    $file_data = chunk_split(base64_encode(file_get_contents($attachment['tmp'])));
    $safe_filename = str_replace(["\r", "\n", '"'], '', $attachment['name']);

    $mail_body  = "--" . $boundary . "\r\n";
    $mail_body .= "Content-Type: text/html; charset=UTF-8\r\n";
    $mail_body .= "Content-Transfer-Encoding: 8bit\r\n\r\n";
    $mail_body .= $html_body . "\r\n\r\n";
    $mail_body .= "--" . $boundary . "\r\n";
    $mail_body .= "Content-Type: " . $attachment['type'] . "; name=\"" . $safe_filename . "\"\r\n";
    $mail_body .= "Content-Disposition: attachment; filename=\"" . $safe_filename . "\"\r\n";
    $mail_body .= "Content-Transfer-Encoding: base64\r\n\r\n";
    $mail_body .= $file_data . "\r\n";
    $mail_body .= "--" . $boundary . "--";
} else {
    $headers .= "Content-Type: text/html; charset=UTF-8\r\n";
    $mail_body = $html_body;
}

// Send email
if (mail($to, $subject, $mail_body, $headers)) {
    if ($is_ajax) {
        header('Content-Type: application/json; charset=UTF-8');
        echo json_encode(['ok' => true, 'redirect' => 'thank-you.html']);
        exit;
    }
    header('Location: thank-you.html');
    exit;
}

respond_error('Your message could not be sent. Please try again later.', $is_ajax);
?>
