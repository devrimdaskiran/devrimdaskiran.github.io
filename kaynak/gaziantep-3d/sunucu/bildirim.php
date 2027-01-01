<?php
/* GAZİANTEP 3D hata bildirimleri. Oyunun index.html dosyasıyla aynı klasöre konur.
   Okumak için aşağıdaki ANAHTAR'ı değiştir, sonra tarayıcıda bildirim.php?anahtar=... adresini aç. */
const ANAHTAR = 'BUNU-DEGISTIR';
$dosya = __DIR__ . '/bildirimler.php'; // ilk satırı exit: dışarıdan açılınca boş görünür
header('X-Content-Type-Options: nosniff'); header('X-Robots-Tag: noindex');
function kes($v, $n) { $s = is_scalar($v) ? (string)$v : ''; return preg_match('/^.{0,' . $n . '}/us', $s, $m) ? $m[0] : ''; }
function son($kod, $mesaj) { http_response_code($kod); header('Content-Type: application/json; charset=utf-8'); echo json_encode(['mesaj' => $mesaj], JSON_UNESCAPED_UNICODE); exit; }
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  $ham = file_get_contents('php://input', false, null, 0, 8001); if (strlen($ham) > 8000) son(413, 'Çok uzun');
  $g = json_decode($ham, true); if (!is_array($g)) son(400, 'Okunamadı');
  $k = ['zaman' => gmdate('c'), 'tur' => kes($g['tur'] ?? '', 40), 'metin' => trim(kes($g['metin'] ?? '', 1000)), 'yer' => kes($g['yer'] ?? '', 160), 'surum' => kes($g['surum'] ?? '', 20), 'arac' => kes($g['arac'] ?? '', 30)];
  foreach (['x', 'z', 'enlem', 'boylam', 'yon'] as $a) $k[$a] = is_numeric($g[$a] ?? null) ? round((float)$g[$a], 6) : 0;
  if ($k['metin'] === '') son(400, 'Mesaj boş');
  if (is_file($dosya) && filesize($dosya) > 5000000) son(507, 'Kutu dolu');
  $f = @fopen($dosya, 'c+'); if (!$f) son(500, 'Klasöre yazılamıyor');
  flock($f, LOCK_EX); fseek($f, 0, SEEK_END); if (ftell($f) === 0) fwrite($f, "<?php exit; ?>\n");
  fwrite($f, json_encode($k, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP) . "\n"); flock($f, LOCK_UN); fclose($f); son(200, 'Alındı');
}
if (ANAHTAR === 'BUNU-DEGISTIR' || !hash_equals(ANAHTAR, kes($_GET['anahtar'] ?? '', 200))) { http_response_code(403); header('Content-Type: text/plain; charset=utf-8'); exit("Bildirimleri görmek için dosyadaki ANAHTAR'ı değiştir ve adrese ?anahtar=... ekle."); }
$l = is_file($dosya) ? array_slice(file($dosya, FILE_IGNORE_NEW_LINES), 1) : [];
if (isset($_GET['indir'])) { header('Content-Type: application/json; charset=utf-8'); header('Content-Disposition: attachment; filename="bildirimler.json"'); echo '[' . implode(",\n", $l) . ']'; exit; }
header('Content-Type: text/html; charset=utf-8'); $h = fn($v) => htmlspecialchars((string)$v, ENT_QUOTES, 'UTF-8');
echo '<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Bildirimler</title><style>body{font:16px/1.5 system-ui;max-width:820px;margin:24px auto;padding:0 16px}li{margin:0 0 18px}small{color:#666}</style><h1>Bildirimler (' . count($l) . ')</h1><p><a href="?indir=1&amp;anahtar=' . $h(rawurlencode(ANAHTAR)) . '">Hepsini indir</a></p><ul>';
foreach (array_reverse($l) as $s) { $b = json_decode($s, true); if (!$b) continue; echo '<li><b>' . $h($b['tur']) . '</b><br>' . nl2br($h($b['metin'])) . '<br><small>' . $h($b['yer']) . ', <a rel="noopener" target="_blank" href="https://www.openstreetmap.org/?mlat=' . $h($b['enlem']) . '&amp;mlon=' . $h($b['boylam']) . '#map=18/' . $h($b['enlem']) . '/' . $h($b['boylam']) . '">haritada aç</a>, oyunda ' . $h($b['x']) . ', ' . $h($b['z']) . ', ' . $h($b['zaman']) . '</small></li>'; }
echo '</ul></html>';
