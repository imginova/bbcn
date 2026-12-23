<#
  =====================================================================
  pack-voices.ps1: packs the voice recordings into js/voices.js.

  Run it from the five-gamer-nights folder in PowerShell:
      powershell -ExecutionPolicy Bypass -File tools/pack-voices.ps1
  (pack-voices.js does exactly the same job with Node.js:
      node tools/pack-voices.js
  use whichever the computer has.)

  Why pack them? A browser won't let a page opened by double-clicking
  index.html read other files from the disk with code, and the game
  needs to read a recording's sound to send it through the "old
  animatronic speaker" filter (sound.js). A script file is always
  allowed to load, so we turn every recording into text (base64: a way
  of writing any file using only letters, digits, + and /) and put it
  in js/voices.js. The recordings in voice/ stay as they are.

  A recording's name in the game is its file name without the ending:
  voice/fre_kill1.mp3 becomes 'fre_kill1'. See VOICE-SCRIPT.md for
  which names the game looks for.
  =====================================================================
#>

$root = Split-Path -Parent $PSScriptRoot
$voiceDir = Join-Path $root 'voice'
$out = Join-Path $root 'js/voices.js'

$files = Get-ChildItem -Path $voiceDir -File |
  Where-Object { $_.Extension -match '^\.(mp3|m4a|wav|ogg)$' } |
  Sort-Object Name

$lines = New-Object System.Collections.Generic.List[string]
$lines.Add('/* =====================================================================')
$lines.Add('   voices.js: the voice recordings, packed as text. MADE BY A TOOL:')
$lines.Add('   do not edit by hand. Put recordings in the voice/ folder and run')
$lines.Add('   tools/pack-voices.ps1 (or node tools/pack-voices.js) to rebuild it.')
$lines.Add('   Each entry is  name: the recording written as base64 text.')
$lines.Add('   ===================================================================== */')
$lines.Add('const VOICE_FILES = {')
foreach ($f in $files) {
  $b64 = [Convert]::ToBase64String([IO.File]::ReadAllBytes($f.FullName))
  $lines.Add("  '$($f.BaseName)': '$b64',")
}
$lines.Add('};')

# UTF-8 without a BOM (the invisible marker some Windows tools put at the start of a file).
[IO.File]::WriteAllLines($out, $lines, (New-Object System.Text.UTF8Encoding $false))
Write-Host "Packed $($files.Count) recordings into js/voices.js"
