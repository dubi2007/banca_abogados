<?php
declare(strict_types=1);
ini_set('display_errors', '0');
header('Content-Type: application/json');
header('Cache-Control: no-store');
function finish(int $http, string $result): never {
    http_response_code($http);
    echo json_encode(['result' => $result]);
    exit;
}
set_exception_handler(static function (Throwable $e) { finish(502, 'unknown'); });
if (empty($_SERVER['HTTPS']) || $_SERVER['HTTPS'] === 'off' ||
    $_SERVER['HTTP_HOST'] !== 'api.faynshteynjuridico.com' ||
    $_SERVER['REQUEST_METHOD'] !== 'POST' || !empty($_SERVER['QUERY_STRING'])) finish(405, 'invalid');
if (($_SERVER['CONTENT_TYPE'] ?? '') !== 'application/json' ||
    (int)($_SERVER['CONTENT_LENGTH'] ?? 0) > 4096) finish(400, 'invalid');
$raw = file_get_contents('php://input', false, null, 0, 4097);
$signature = base64_decode($_SERVER['HTTP_X_RECOVERY_SIGNATURE'] ?? '', true);
$key = <<<'PEM'
-----BEGIN PUBLIC KEY-----
MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEyb57vHeoiJcnsR5OdtAU/p9liOWU
WFv9zTfg/Q8QsJnr8NLKZp/DhDX3sPHObKbd11k/DFjLR37UZsqJCM+h+A==
-----END PUBLIC KEY-----
PEM;
if (!$raw || strlen($raw) > 4096 || !$signature || strlen($signature) > 80 ||
    openssl_verify($raw, $signature, $key, OPENSSL_ALGO_SHA256) !== 1) finish(403, 'signature');
$data = json_decode($raw, true, 4);
$now = time();
if (($data['aud'] ?? '') !== 'faynshteyn-recovery-v1' || !is_int($data['ts'] ?? null) ||
    abs($now - $data['ts']) > 60 || !preg_match('/^[a-f0-9]{48}$/D', $data['nonce'] ?? '')) finish(403, 'expired');
$check = ($data['action'] ?? '') === 'check';
if (!$check) {
    $email = $data['email'] ?? '';
    $password = $data['password'] ?? '';
    if (($data['action'] ?? '') !== 'reset' || !is_string($email) ||
        !filter_var($email, FILTER_VALIDATE_EMAIL) || !str_ends_with($email, '@faynshteynjuridico.com') ||
        !is_string($password) || strlen($password) < 12 || strlen($password) > 512 ||
        strpbrk($password, "\r\n\0") !== false) finish(400, 'invalid');
}
// One private directory per nonce. mkdir is atomic even with concurrent requests.
umask(0077);
$prefix = '/home/faynshte/.webmail-nonce-';
$nonce = $prefix . $data['nonce'];
if (!@mkdir($nonce, 0700)) finish(is_dir($nonce) ? 409 : 503, 'nonce');
foreach (glob($prefix . '*', GLOB_ONLYDIR) ?: [] as $dir) {
    if (preg_match('/^[a-f0-9]{48}$/D', substr($dir, strlen($prefix))) &&
        ($mtime = @filemtime($dir)) && $mtime < $now - 180) @rmdir($dir);
}
$token = require '/home/faynshte/webmail-credential.php';
if (!is_string($token) || !preg_match('/^[a-zA-Z0-9_-]{20,150}$/D', $token)) finish(503, 'configuration');
$path = $check ? 'list_pops?skip_main=1' : 'passwd_pop';
$c = curl_init('https://paul.ihost1001.com:2083/execute/Email/' . $path);
curl_setopt_array($c, [
    CURLOPT_RETURNTRANSFER => true, CURLOPT_FOLLOWLOCATION => false,
    CURLOPT_SSL_VERIFYPEER => true, CURLOPT_SSL_VERIFYHOST => 2,
    CURLOPT_CONNECTTIMEOUT => 4, CURLOPT_TIMEOUT => 9,
    CURLOPT_HTTPHEADER => ['Accept: application/json', 'Authorization: cpanel faynshte:' . $token]
]);
if (!$check) curl_setopt($c, CURLOPT_POSTFIELDS, ['email' => $email, 'password' => $password]);
$res = curl_exec($c);
$status = curl_getinfo($c, CURLINFO_HTTP_CODE);
if (in_array($status, [401,403], true)) finish(200, 'denied');
if ($status !== 200 || !is_string($res)) finish(502, 'unknown');
$json = json_decode($res, true);
$result = $json['result'] ?? $json;
if (($result['status'] ?? null) === 1) finish(200, $check ? 'ready' : 'changed');
if (($result['status'] ?? null) !== 0) finish(502, 'unknown');
$errors = json_encode($result['errors'] ?? []);
if (preg_match('/strength|too weak|minimum password|password must/i', $errors)) finish(200, 'policy');
if (preg_match('/denied|not authorized|not permitted|disabled/i', $errors)) finish(200, 'denied');
finish(200, 'rejected');
