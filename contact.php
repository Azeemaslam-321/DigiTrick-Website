<?php
declare(strict_types=1);

// Retired endpoint. The contact form now prepares a WhatsApp message in the browser.
http_response_code(410);
header('Content-Type: text/plain; charset=utf-8');
header('Cache-Control: no-store');
echo 'This form endpoint has moved. Use the Contact section on the Digi Trick Consultancy homepage.';
