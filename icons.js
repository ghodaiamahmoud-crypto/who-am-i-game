/* =====================================================
   رسومات SVG لكل إجابة + شخصية الروبوت (بدون ملفات خارجية)
   المفتاح = نص الإجابة الصحيحة بالظبط
   ===================================================== */
const _svg = inner => `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" stroke-linejoin="round" stroke-linecap="round">${inner}</svg>`;
const _txt = (t, size, fill = "#fff", y = 50) =>
  `<text x="50" y="${y + size * 0.35}" text-anchor="middle" font-family="Segoe UI,Arial,sans-serif" font-weight="800" font-size="${size}" fill="${fill}">${t}</text>`;
const _badge = (bg, t, size = 30, fg = "#fff") =>
  _svg(`<rect x="8" y="8" width="84" height="84" rx="20" fill="${bg}"/>` + _txt(t, size, fg));

/* شبكة عصبية للذكاء الاصطناعي */
const _neural = (() => {
  const cols = [[[18, 28], [18, 50], [18, 72]], [[50, 20], [50, 40], [50, 60], [50, 80]], [[82, 38], [82, 62]]];
  let lines = "", nodes = "";
  for (let c = 0; c < cols.length - 1; c++)
    cols[c].forEach(a => cols[c + 1].forEach(b => { lines += `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`; }));
  cols.flat().forEach(n => { nodes += `<circle cx="${n[0]}" cy="${n[1]}" r="6" fill="#E6C27A" stroke="#1A0910" stroke-width="2"/>`; });
  return _svg(`<path d="${lines}" stroke="#D8A7B1" stroke-width="2.5" fill="none"/>${nodes}`);
})();

const ICONS = {
  "CPU": _svg(`<path d="M36 10V24M50 10V24M64 10V24M36 76V90M50 76V90M64 76V90M10 36H24M10 50H24M10 64H24M76 36H90M76 50H90M76 64H90" stroke="#b8c4d6" stroke-width="5"/><rect x="22" y="22" width="56" height="56" rx="8" fill="#4f5d75"/><rect x="34" y="34" width="32" height="32" rx="4" fill="#E6C27A"/>${_txt("CPU", 13, "#04101c")}`),

  "RAM": _svg(`<rect x="6" y="28" width="88" height="44" rx="5" fill="#2e9e5b"/><rect x="14" y="34" width="14" height="22" rx="2" fill="#1b2a41"/><rect x="32" y="34" width="14" height="22" rx="2" fill="#1b2a41"/><rect x="50" y="34" width="14" height="22" rx="2" fill="#1b2a41"/><rect x="68" y="34" width="14" height="22" rx="2" fill="#1b2a41"/><path d="M12 76H88" stroke="#ffd166" stroke-width="8" stroke-dasharray="5 3"/><path d="M46 72v-4" stroke="#1A0910" stroke-width="3"/>`),

  "Mouse": _svg(`<rect x="28" y="10" width="44" height="80" rx="22" fill="#e6eef8" stroke="#9aa9bd" stroke-width="3"/><path d="M50 10V42M28 42H72" stroke="#9aa9bd" stroke-width="3"/><rect x="46" y="20" width="8" height="15" rx="4" fill="#C94B68"/>`),

  "Monitor": _svg(`<rect x="8" y="14" width="84" height="54" rx="7" fill="#1b2a41" stroke="#9aa9bd" stroke-width="4"/><rect x="15" y="21" width="70" height="40" rx="3" fill="#E6C27A" opacity=".9"/><path d="M15 50L35 36L50 46L68 28L85 42V61H15Z" fill="#C94B68" opacity=".7"/><path d="M50 68V82M30 86H70" stroke="#9aa9bd" stroke-width="6"/>`),

  "Keyboard": _svg(`<rect x="5" y="26" width="90" height="48" rx="9" fill="#3a4a63"/><path d="M15 38H85M15 50H85" stroke="#d6e4f7" stroke-width="7" stroke-dasharray="7 4"/><path d="M28 63H72" stroke="#d6e4f7" stroke-width="7"/>`),

  "Hard Disk": _svg(`<rect x="10" y="12" width="80" height="76" rx="10" fill="#5b6b84"/><circle cx="48" cy="46" r="27" fill="#2a3447"/><circle cx="48" cy="46" r="9" fill="#9aa9bd"/><circle cx="48" cy="46" r="3" fill="#2a3447"/><path d="M80 18L54 44" stroke="#ffd166" stroke-width="5"/><circle cx="24" cy="80" r="4" fill="#2ee59d"/>`),

  "Motherboard": _svg(`<rect x="8" y="8" width="84" height="84" rx="8" fill="#1f7a55"/><rect x="26" y="26" width="30" height="30" rx="3" fill="#c0cad8"/><rect x="31" y="31" width="20" height="20" rx="2" fill="#7d8fa6"/><path d="M70 18V58M79 18V58" stroke="#111c2e" stroke-width="5"/><path d="M14 70H44L52 80H86M14 84H34" stroke="#7ef2b9" stroke-width="2.5" fill="none"/><circle cx="20" cy="22" r="5" fill="#ffd166"/><circle cx="20" cy="40" r="5" fill="#ffd166"/>`),

  "GPU": _svg(`<rect x="5" y="26" width="90" height="48" rx="7" fill="#2d3a52"/><circle cx="32" cy="50" r="17" fill="#111c2e" stroke="#E6C27A" stroke-width="3"/><circle cx="68" cy="50" r="17" fill="#111c2e" stroke="#E6C27A" stroke-width="3"/><path d="M32 36V64M18 50H46M68 36V64M54 50H82" stroke="#E6C27A" stroke-width="3"/><circle cx="32" cy="50" r="4" fill="#E6C27A"/><circle cx="68" cy="50" r="4" fill="#E6C27A"/><path d="M14 80H66" stroke="#ffd166" stroke-width="6" stroke-dasharray="4 3"/>`),

  "Printer": _svg(`<rect x="26" y="12" width="48" height="28" rx="3" fill="#fff"/><rect x="10" y="36" width="80" height="34" rx="9" fill="#7d8fa6"/><rect x="26" y="58" width="48" height="30" rx="3" fill="#fff" stroke="#9aa9bd" stroke-width="2"/><path d="M33 68H67M33 76H58" stroke="#9aa9bd" stroke-width="3"/><circle cx="78" cy="46" r="3.5" fill="#2ee59d"/>`),

  "Scanner": _svg(`<path d="M18 46L26 28H74L82 46Z" fill="#9aa9bd"/><rect x="8" y="46" width="84" height="30" rx="7" fill="#5b6b84"/><rect x="16" y="54" width="68" height="6" rx="3" fill="#E6C27A"/><rect x="14" y="40" width="72" height="8" rx="3" fill="#7d8fa6"/><rect x="30" y="76" width="40" height="12" rx="2" fill="#fff"/>`),

  "Windows": _svg(`<path d="M10 24L45 18V47H10Z M52 17L90 10V47H52Z M10 53H45V82L10 76Z M52 53H90V90L52 83Z" fill="#29a8ff"/>`),

  "Chrome": _svg(`<path d="M50 50L50 10A40 40 0 0 1 84.6 70Z" fill="#ea4335"/><path d="M50 50L84.6 70A40 40 0 0 1 15.4 70Z" fill="#34a853"/><path d="M50 50L15.4 70A40 40 0 0 1 50 10Z" fill="#fbbc05"/><circle cx="50" cy="50" r="20" fill="#fff"/><circle cx="50" cy="50" r="14" fill="#4285f4"/>`),

  "Word": _svg(`<rect x="8" y="8" width="84" height="84" rx="16" fill="#2b579a"/><rect x="40" y="24" width="44" height="52" rx="4" fill="#fff" opacity=".95"/><path d="M48 38H76M48 48H76M48 58H76" stroke="#2b579a" stroke-width="4"/>${_txt("W", 42, "#fff", 50).replace('x="50"', 'x="30"')}`),

  "PowerPoint": _svg(`<rect x="8" y="8" width="84" height="84" rx="16" fill="#d24726"/><rect x="40" y="24" width="44" height="52" rx="4" fill="#fff" opacity=".95"/><circle cx="62" cy="50" r="13" fill="none" stroke="#d24726" stroke-width="6"/>${_txt("P", 42, "#fff", 50).replace('x="50"', 'x="30"')}`),

  "Excel": _svg(`<rect x="8" y="8" width="84" height="84" rx="16" fill="#217346"/><rect x="40" y="24" width="44" height="52" rx="4" fill="#fff" opacity=".95"/><path d="M40 37H84M40 50H84M40 63H84M62 24V76" stroke="#217346" stroke-width="3"/>${_txt("X", 42, "#fff", 50).replace('x="50"', 'x="26"')}`),

  "Android": _svg(`<path d="M30 14L38 28M70 14L62 28" stroke="#3ddc84" stroke-width="4"/><path d="M20 52A30 30 0 0 1 80 52Z" fill="#3ddc84"/><circle cx="38" cy="40" r="3.5" fill="#1A0910"/><circle cx="62" cy="40" r="3.5" fill="#1A0910"/><rect x="20" y="56" width="60" height="28" rx="8" fill="#3ddc84"/><rect x="8" y="58" width="9" height="22" rx="4.5" fill="#3ddc84"/><rect x="83" y="58" width="9" height="22" rx="4.5" fill="#3ddc84"/>`),

  "Antivirus": _svg(`<path d="M50 8L84 20V48C84 70 68 84 50 92C32 84 16 70 16 48V20Z" fill="#2ee59d"/><path d="M50 8L84 20V48C84 70 68 84 50 92Z" fill="#00b97a"/><path d="M34 50L46 62L68 38" stroke="#fff" stroke-width="9" fill="none"/>`),

  "WinRAR": _svg(`<rect x="12" y="64" width="76" height="18" rx="4" fill="#8e44ad"/><rect x="18" y="44" width="64" height="18" rx="4" fill="#2e86de"/><rect x="14" y="24" width="72" height="18" rx="4" fill="#e84393"/><path d="M50 20V86" stroke="#ffd166" stroke-width="5" stroke-dasharray="5 4"/>`),

  "VLC": _svg(`<path d="M50 10L82 80H18Z" fill="#ff8800"/><path d="M41 36H59L63 47H37ZM33 57H67L71 68H29Z" fill="#fff"/><rect x="10" y="80" width="80" height="10" rx="4" fill="#333"/>`),

  "Linux": _svg(`<ellipse cx="50" cy="52" rx="27" ry="36" fill="#222"/><ellipse cx="50" cy="62" rx="17" ry="25" fill="#f4f4f4"/><circle cx="41" cy="30" r="6" fill="#fff"/><circle cx="59" cy="30" r="6" fill="#fff"/><circle cx="42" cy="31" r="3" fill="#000"/><circle cx="58" cy="31" r="3" fill="#000"/><path d="M42 38L50 46L58 38Z" fill="#ffb400"/><ellipse cx="35" cy="90" rx="12" ry="5" fill="#ffb400"/><ellipse cx="65" cy="90" rx="12" ry="5" fill="#ffb400"/>`),

  "HTML": _svg(`<rect x="8" y="8" width="84" height="84" rx="18" fill="#e44d26"/>${_txt("&lt;/&gt;", 30, "#fff", 44)}${_txt("HTML", 17, "#fff", 72)}`),
  "CSS": _svg(`<rect x="8" y="8" width="84" height="84" rx="18" fill="#264de4"/>${_txt("{ }", 34, "#fff", 44)}${_txt("CSS", 18, "#fff", 72)}`),
  "JavaScript": _badge("#f7df1e", "JS", 40, "#222"),
  "Python": _svg(`<rect x="10" y="10" width="52" height="52" rx="15" fill="#3776ab"/><rect x="38" y="38" width="52" height="52" rx="15" fill="#ffd43b"/><circle cx="28" cy="26" r="4" fill="#fff"/><circle cx="72" cy="74" r="4" fill="#3776ab"/>${_txt("Py", 20, "#fff", 40).replace('x="50"', 'x="38"')}`),
  "SQL": _svg(`<rect x="8" y="8" width="84" height="84" rx="18" fill="#336791"/><ellipse cx="50" cy="30" rx="22" ry="8" fill="#9ecbf0"/><path d="M28 30V54C28 59 38 63 50 63S72 59 72 54V30" fill="#6fa8d6"/><path d="M28 42C28 47 38 51 50 51S72 47 72 42" stroke="#336791" stroke-width="2" fill="none"/>${_txt("SQL", 16, "#fff", 80)}`),

  "Java": _svg(`<path d="M38 14C32 22 44 26 38 34M52 10C45 20 58 24 52 36" stroke="#5382a1" stroke-width="4" fill="none"/><path d="M20 44H70V62A20 20 0 0 1 50 82H40A20 20 0 0 1 20 62Z" fill="#e76f00"/><path d="M70 50H76A10 10 0 0 1 76 70H68" stroke="#e76f00" stroke-width="6" fill="none"/><ellipse cx="45" cy="88" rx="32" ry="5" fill="#5382a1"/>`),
  "C++": _badge("#00599c", "C++", 34),
  "PHP": _svg(`<ellipse cx="50" cy="50" rx="43" ry="28" fill="#777bb3"/>${_txt("php", 28, "#fff", 50)}`),
  "Dart": _svg(`<rect x="8" y="8" width="84" height="84" rx="18" fill="#0175c2"/><path d="M26 66L26 40L40 24L72 24L72 56L56 76L36 76Z" fill="#40c4ff"/><path d="M40 24L72 56L56 76L26 40Z" fill="#fff" opacity=".35"/>${_txt("Dart", 15, "#fff", 86)}`),
  "Swift": _svg(`<rect x="8" y="8" width="84" height="84" rx="20" fill="#f05138"/><path d="M72 28C56 44 40 52 24 58C36 64 52 66 66 58C60 66 50 72 38 72C58 76 74 62 72 28Z" fill="#fff"/>`),

  "Router": _svg(`<path d="M24 54V20M76 54V20" stroke="#9aa9bd" stroke-width="5"/><circle cx="24" cy="18" r="5" fill="#E6C27A"/><circle cx="76" cy="18" r="5" fill="#E6C27A"/><rect x="8" y="52" width="84" height="30" rx="9" fill="#2d3a52"/><circle cx="26" cy="67" r="4" fill="#2ee59d"/><circle cx="40" cy="67" r="4" fill="#2ee59d"/><circle cx="54" cy="67" r="4" fill="#ffd166"/><path d="M68 67H82" stroke="#9aa9bd" stroke-width="4"/>`),

  "Database": _svg(`<path d="M18 22V76C18 84 32 90 50 90S82 84 82 76V22Z" fill="#C94B68"/><ellipse cx="50" cy="22" rx="32" ry="12" fill="#E08AA0"/><path d="M18 42C18 50 32 56 50 56S82 50 82 42M18 60C18 68 32 74 50 74S82 68 82 60" stroke="#fff" stroke-width="3" fill="none" opacity=".6"/>`),

  "Cybersecurity": _svg(`<path d="M34 46V32A16 16 0 0 1 66 32V46" stroke="#9aa9bd" stroke-width="9" fill="none"/><rect x="22" y="44" width="56" height="44" rx="9" fill="#ffd166"/><circle cx="50" cy="62" r="7" fill="#1A0910"/><rect x="47" y="64" width="6" height="14" rx="2" fill="#1A0910"/>`),

  "Artificial Intelligence": _neural,

  "IP Address": _svg(`<circle cx="50" cy="40" r="30" fill="#1b4b8f"/><ellipse cx="50" cy="40" rx="12" ry="30" fill="none" stroke="#F1D9A0" stroke-width="2.5"/><path d="M20 40H80M26 24H74M26 56H74" stroke="#F1D9A0" stroke-width="2.5"/><rect x="8" y="76" width="84" height="18" rx="9" fill="#0b1a33" stroke="#E6C27A" stroke-width="2"/>${_txt("192.168.1.1", 12, "#E6C27A", 85)}`),

  "Cloud Computing": _svg(`<path d="M28 74A17 17 0 0 1 26 40A24 24 0 0 1 72 34A20 20 0 0 1 74 74Z" fill="#e3f2fd"/><path d="M50 66V44M40 53L50 43L60 53" stroke="#C94B68" stroke-width="6" fill="none"/>`),

  "Wi-Fi": _svg(`<g stroke="#E6C27A" stroke-width="8" fill="none"><path d="M34.4 62.4A22 22 0 0 1 65.6 62.4"/><path d="M21.7 49.7A40 40 0 0 1 78.3 49.7"/><path d="M9 37A58 58 0 0 1 91 37"/></g><circle cx="50" cy="78" r="7" fill="#E6C27A"/>`),

  "Blockchain": _svg(`<rect x="5" y="34" width="26" height="32" rx="6" fill="#f7931a"/><rect x="37" y="34" width="26" height="32" rx="6" fill="#C94B68"/><rect x="69" y="34" width="26" height="32" rx="6" fill="#2ee59d"/><path d="M31 50H37M63 50H69" stroke="#fff" stroke-width="5"/><path d="M12 44H24M12 52H24M44 44H56M44 52H56M76 44H88M76 52H88" stroke="#fff" stroke-width="3" opacity=".8"/>`),

  "Firewall": _svg(`<path d="M50 4C58 16 70 22 68 36C66 44 58 48 50 48C42 48 34 44 32 36C30 22 42 16 50 4Z" fill="#ff7a1a"/><path d="M50 22C54 28 59 31 58 38C57 42 54 44 50 44C46 44 43 42 42 38C41 31 46 28 50 22Z" fill="#ffd166"/><rect x="8" y="48" width="84" height="42" rx="4" fill="#c0392b"/><path d="M8 62H92M8 76H92M30 48V62M60 48V62M18 62V76M46 62V76M74 62V76M30 76V90M60 76V90" stroke="#7b241c" stroke-width="3"/>`),

  "Bit": _svg(`<rect x="6" y="28" width="40" height="46" rx="9" fill="#1b2a41" stroke="#E6C27A" stroke-width="3"/><rect x="54" y="28" width="40" height="46" rx="9" fill="#1b2a41" stroke="#2ee59d" stroke-width="3"/>${_txt("0", 36, "#E6C27A", 51).replace('x="50"', 'x="26"')}${_txt("1", 36, "#2ee59d", 51).replace('x="50"', 'x="74"')}${_txt("BIT", 12, "#9aa9bd", 88)}`)
};

/* ---------- شخصية الروبوت "بوتو" ---------- */
const MASCOT_SVG = `
<svg class="mascot" viewBox="0 0 120 150" xmlns="http://www.w3.org/2000/svg" stroke-linecap="round" stroke-linejoin="round">
  <g class="m-body">
    <line x1="60" y1="16" x2="60" y2="32" stroke="#D4B896" stroke-width="4"/>
    <circle class="m-antenna" cx="60" cy="11" r="7" fill="#F0D9A8"/>
    <rect x="22" y="30" width="76" height="62" rx="22" fill="#8E1B3A" stroke="#E6C27A" stroke-width="2.5"/>
    <rect x="30" y="39" width="60" height="44" rx="15" fill="#1A0910"/>
    <g class="m-eyes e-normal"><circle cx="47" cy="58" r="8" fill="#F0D9A8"/><circle cx="73" cy="58" r="8" fill="#F0D9A8"/><circle class="pupil" cx="47" cy="58" r="3.4" fill="#1A0910"/><circle class="pupil" cx="73" cy="58" r="3.4" fill="#1A0910"/></g>
    <g class="m-eyes e-happy"><path d="M39 62A8 8 0 0 1 55 62M65 62A8 8 0 0 1 81 62" stroke="#F0D9A8" stroke-width="4.5" fill="none"/></g>
    <g class="m-eyes e-sad"><path d="M40 52L54 66M54 52L40 66M66 52L80 66M80 52L66 66" stroke="#ff4d6d" stroke-width="4.5" fill="none"/></g>
    <g class="m-eyes e-think"><circle cx="47" cy="56" r="8" fill="#F0D9A8"/><circle cx="73" cy="56" r="8" fill="#F0D9A8"/><circle cx="50" cy="52.5" r="3.4" fill="#1A0910"/><circle cx="76" cy="52.5" r="3.4" fill="#1A0910"/><path d="M66 44L80 41" stroke="#F0D9A8" stroke-width="3" fill="none"/></g>
    <path class="m-mouth mo-smile" d="M49 73Q60 81 71 73" stroke="#F0D9A8" stroke-width="4" fill="none"/>
    <path class="m-mouth mo-open" d="M48 71Q60 87 72 71Z" fill="#E6C27A"/>
    <path class="m-mouth mo-sad" d="M49 78Q60 69 71 78" stroke="#ff4d6d" stroke-width="4" fill="none"/>
    <path class="m-mouth mo-flat" d="M51 75H69" stroke="#F0D9A8" stroke-width="4" fill="none"/>
    <rect x="36" y="94" width="48" height="36" rx="13" fill="#6D1229" stroke="#E6C27A" stroke-width="2"/>
    <circle cx="60" cy="112" r="7" fill="#F0D9A8" class="m-core"/>
    <rect class="m-arm arm-l" x="14" y="98" width="24" height="10" rx="5" fill="#D4B896"/>
    <rect class="m-arm arm-r" x="82" y="98" width="24" height="10" rx="5" fill="#D4B896"/>
    <rect x="42" y="130" width="12" height="14" rx="5" fill="#D4B896"/>
    <rect x="66" y="130" width="12" height="14" rx="5" fill="#D4B896"/>
  </g>
</svg>`;
