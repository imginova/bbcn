/* =====================================================================
   pack-voices.js: packs the voice recordings into js/voices.js.

   Run it with:   node tools/pack-voices.js
   It does exactly the same job as tools/pack-voices.ps1 (for computers
   with PowerShell but no Node.js). Why the recordings get packed at all
   is explained at the top of that file.
   ===================================================================== */

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const voiceDir = path.join(root, 'voice');

const files = fs.readdirSync(voiceDir).filter(f => /\.(mp3|m4a|wav|ogg)$/i.test(f)).sort();
const entries = files.map(f => {
  const name = f.replace(/\.[^.]+$/, '');   // fre_kill1.mp3 -> fre_kill1
  return `  '${name}': '${fs.readFileSync(path.join(voiceDir, f)).toString('base64')}',`;
});

const text = `/* =====================================================================
   voices.js: the voice recordings, packed as text. MADE BY A TOOL:
   do not edit by hand. Put recordings in the voice/ folder and run
   tools/pack-voices.ps1 (or node tools/pack-voices.js) to rebuild it.
   Each entry is  name: the recording written as base64 text.
   ===================================================================== */
const VOICE_FILES = {
${entries.join('\n')}
};
`;
fs.writeFileSync(path.join(root, 'js', 'voices.js'), text);
console.log(`Packed ${files.length} recordings into js/voices.js`);
