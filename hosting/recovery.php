<?php
declare(strict_types=1);
ini_set('display_errors', '0');
header('Content-Type: application/json');
header('Cache-Control: no-store');
const PROTECTED_ACCOUNTS = [
    'admin', 'gerencia', 'administrador', 'root', 'postmaster', 'soporte', 'sistemas',
    'seguridad', 'finanzas', 'tesoreria', 'bancos', 'dominios', 'faynshte',
];
$home = dirname(__DIR__);
$private = $home . '/webmail-nonces';
$peer = filter_var($_SERVER['REMOTE_ADDR'] ?? '', FILTER_VALIDATE_IP) ?: 'unknown';
$audit = ['peer_ip' => $peer, 'client_ip' => null, 'action' => 'unverified', 'email' => null];

function recordEvent(int $http, string $result): bool {
    global $private, $audit;
    $line = json_encode($audit + ['utc' => gmdate('c'), 'http' => $http, 'result' => $result]) . "\n";
    $lock = @fopen($private . '/audit.lock', 'c');
    if (!$lock || !flock($lock, LOCK_EX)) return false;
    try {
        $file = $private . '/audit.jsonl';
        clearstatcache(true, $file);
        if (is_file($file) && filesize($file) >= 5242880 && !@rename($file, $file . '.1')) return false;
        return @file_put_contents($file, $line, FILE_APPEND) === strlen($line) && @chmod($file, 0600);
    } finally {
        fclose($lock);
    }
}

function finish(int $http, string $result, array $extra = []): never {
    if (!recordEvent($http, $result)) error_log('Webmail audit write failed');
    http_response_code($http);
    echo json_encode(['result' => $result] + $extra);
    exit;
}
// Fixed number of locked counter files even when many IPs connect.
function permit(string $key, int $max, int $seconds): bool {
    global $private;
    $hash = hash('sha256', $key);
    $fp = @fopen($private . '/rate-' . substr($hash, 0, 2), 'c+');
    if (!$fp || !flock($fp, LOCK_EX)) throw new RuntimeException();
    try {
        $now = time();
        $raw = stream_get_contents($fp);
        $rows = $raw === '' ? [] : json_decode($raw, true, 4, JSON_THROW_ON_ERROR);
        if (!is_array($rows)) throw new RuntimeException();
        foreach ($rows as $id => $row) if ($row[0] <= $now) unset($rows[$id]);
        $rows[$hash] ??= [$now + $seconds, 0];
        if ($rows[$hash][1] >= $max || count($rows) > 2048) return false;
        $rows[$hash][1]++;
        $next = json_encode($rows, JSON_THROW_ON_ERROR);
        if (!rewind($fp) || fwrite($fp, $next) !== strlen($next) ||
            !ftruncate($fp, strlen($next)) || !fflush($fp)) throw new RuntimeException();
        return true;
    } finally {
        fclose($fp);
    }
}

if (is_link($private) || (!is_dir($private) && !@mkdir($private, 0700) && !is_dir($private)) ||
    (fileperms($private) & 0777) !== 0700) {
    http_response_code(503);
    exit('{"result":"configuration"}');
}
set_exception_handler(static function (Throwable $e) { finish(502, 'unknown'); });
if (!permit('peer:' . $peer, 60, 60)) finish(429, 'throttled');
if (empty($_SERVER['HTTPS']) || $_SERVER['HTTPS'] === 'off' ||
    $_SERVER['HTTP_HOST'] !== 'api.faynshteynjuridico.com' ||
    $_SERVER['REQUEST_METHOD'] !== 'POST' || !empty($_SERVER['QUERY_STRING'])) finish(405, 'invalid');
$mime = strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '', 2)[0]));
if ($mime !== 'application/json' ||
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
if (!is_array($data) || !is_string($data['nonce'] ?? null)) finish(400, 'invalid');
$now = time();
if (($data['aud'] ?? '') !== 'faynshteyn-recovery-v1' || !is_int($data['ts'] ?? null) ||
    abs($now - $data['ts']) > 60 || !preg_match('/^[a-f0-9]{48}$/D', $data['nonce'] ?? '')) finish(403, 'expired');
if (!in_array($data['action'] ?? null, ['check', 'reset', 'admin-list', 'admin-reset', 'admin-create', 'admin-delete'], true)) finish(400, 'invalid');
$deleting = $data['action'] === 'admin-delete';
$creating = $data['action'] === 'admin-create';
$audit['action'] = $data['action'];
$admin = str_starts_with($data['action'], 'admin-');
if ($admin) {
    if (($data['actor'] ?? null) !== 'gaa@faynshteynjuridico.com') finish(403, 'denied');
    $audit['actor'] = $data['actor'];
    if (is_string($data['clientIp'] ?? null) && filter_var($data['clientIp'], FILTER_VALIDATE_IP))
        $audit['client_ip'] = $data['clientIp'];
    if (!permit('admin:' . $data['action'], $data['action'] === 'admin-list' ? 30 : 5, 300))
        finish(429, 'throttled');
}
$check = in_array($data['action'], ['check', 'admin-list'], true);
if (!$check) {
    $client = $data['clientIp'] ?? null;
    if (is_string($client) && filter_var($client, FILTER_VALIDATE_IP)) $audit['client_ip'] = $client;
    if (!is_string($data['email'] ?? null)) finish(400, 'invalid');
    $email = strtolower(trim($data['email']));
    if (!preg_match('/^[a-z0-9._+-]{1,64}@faynshteynjuridico\.com$/D', $email) ||
        !filter_var($email, FILTER_VALIDATE_EMAIL)) finish(400, 'invalid');
    $audit['email'] = $email;
    $account = explode('+', explode('@', $email, 2)[0], 2)[0];
    if (($creating || $deleting) && (!preg_match('/^[a-z0-9][a-z0-9._-]{0,63}$/D', $account) ||
        in_array($account, ['cpanel','webmail','whm','abuse','hostmaster','webmaster','mailer-daemon'], true)))
        finish(403, 'protected');
    if (in_array($account, PROTECTED_ACCOUNTS, true) ||
        ($admin && ($account === 'gaa' || str_contains($email, '+')))) finish(403, 'protected');
    if ($deleting) {
        if (($data['confirmation'] ?? null) !== $email || isset($data['password'])) finish(400, 'invalid');
    } else {
        $password = $data['password'] ?? '';
        if (!is_string($password) || strlen($password) < 12 || strlen($password) > 512 ||
            strpbrk($password, "\r\n\0") !== false) finish(400, 'invalid');
    }
}
// One private directory per nonce. mkdir is atomic even with concurrent requests.
$nonce = $private . '/' . $data['nonce'];
if (!@mkdir($nonce, 0700)) finish(is_dir($nonce) ? 409 : 503, 'nonce');
if (random_int(1, 20) === 1) {
    foreach (glob($private . '/*', GLOB_ONLYDIR) ?: [] as $dir) {
        if (preg_match('/^[a-f0-9]{48}$/D', basename($dir)) && !is_link($dir) &&
            ($mtime = @filemtime($dir)) && $mtime < $now - 180) @rmdir($dir);
    }
}
if (!$check && (!permit('account:' . $account, 5, 900) || !permit('reset', 30, 60))) finish(429, 'throttled');
$credentials = $home . '/webmail-credential.php';
if (!is_file($credentials) || is_link($credentials) || !is_readable($credentials) ||
    (fileperms($credentials) & 0077) !== 0) finish(503, 'configuration');
try {
    $token = require $credentials;
} catch (Throwable $e) {
    finish(503, 'configuration');
}
if (!is_string($token) || !preg_match('/^[a-zA-Z0-9_-]{20,150}$/D', $token)) finish(503, 'configuration');
$path = match ($data['action']) {
    'check', 'admin-list' => 'list_pops?skip_main=1',
    'admin-create' => 'add_pop',
    'admin-delete' => 'delete_pop',
    'reset', 'admin-reset' => 'passwd_pop',
};
$c = curl_init('https://paul.ihost1001.com:2083/execute/Email/' . $path);
curl_setopt_array($c, [
    CURLOPT_RETURNTRANSFER => true, CURLOPT_FOLLOWLOCATION => false,
    CURLOPT_SSL_VERIFYPEER => true, CURLOPT_SSL_VERIFYHOST => 2,
    CURLOPT_CONNECTTIMEOUT => 4, CURLOPT_TIMEOUT => 9,
    CURLOPT_HTTPHEADER => ['Accept: application/json', 'Authorization: cpanel faynshte:' . $token]
]);
if (!$check) {
    if (!recordEvent(0, 'attempt')) finish(503, 'audit');
    if ($deleting) {
        $fields = ['email' => $account, 'domain' => 'faynshteynjuridico.com'];
    } elseif ($creating) {
        $fields = [
            'email' => $account, 'domain' => 'faynshteynjuridico.com', 'password' => $password,
            'quota' => 1024, 'send_welcome_email' => 0,
        ];
    } else {
        $fields = ['email' => $email, 'password' => $password];
    }
    curl_setopt($c, CURLOPT_POSTFIELDS, http_build_query($fields, '', '&', PHP_QUERY_RFC3986));
}
$res = curl_exec($c);
$status = curl_getinfo($c, CURLINFO_HTTP_CODE);
if (in_array($status, [401,403], true)) finish(200, 'denied');
if ($status !== 200 || !is_string($res)) finish(502, 'unknown');
$json = json_decode($res, true);
if (!is_array($json)) finish(502, 'unknown');
$result = array_key_exists('result', $json) ? $json['result'] : $json;
if (!is_array($result)) finish(502, 'unknown');
if (($result['status'] ?? null) === 1 && $data['action'] === 'admin-list') {
    if (!is_array($result['data'] ?? null)) finish(502, 'unknown');
    $addresses = [];
    foreach ($result['data'] as $row) {
        if (!is_array($row)) continue;
        foreach (['login', 'email'] as $field) {
            if (!is_string($row[$field] ?? null)) continue;
            $address = strtolower($row[$field]);
            if (preg_match('/^[a-z0-9._-]{1,64}@faynshteynjuridico\.com$/D', $address)
                && filter_var($address, FILTER_VALIDATE_EMAIL)) {
                $addresses[$address] = true;
                break;
            }
        }
    }
    if (!isset($addresses[$data['actor']])) finish(403, 'denied');
    ksort($addresses);
    finish(200, 'listed', ['mailboxes' => array_keys($addresses)]);
}
if (($result['status'] ?? null) === 1 && $deleting) finish(200, 'deleted');
if (($result['status'] ?? null) === 1) finish(200, $check ? 'ready' : ($creating ? 'created' : 'changed'));
if (($result['status'] ?? null) !== 0) finish(502, 'unknown');
$errors = json_encode($result['errors'] ?? []);
if ($creating && preg_match('/already exists|already in use|ya existe/i', $errors)) finish(200, 'exists');
if ($creating && preg_match('/quota|disk space|maximum number of email/i', $errors)) finish(200, 'quota');
if (preg_match('/strength|too weak|minimum password|password must/i', $errors)) finish(200, 'policy');
if (preg_match('/denied|not authorized|not permitted|disabled/i', $errors)) finish(200, 'denied');
finish(200, 'rejected');
