param([switch]$Estimate,[switch]$Navigation)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
Add-Type -AssemblyName System.Web.Extensions
$json = New-Object System.Web.Script.Serialization.JavaScriptSerializer
$json.MaxJsonLength = 10000000
$utf8 = New-Object System.Text.UTF8Encoding($false)

function Read-Index($name, $variable) {
    $raw = [IO.File]::ReadAllText((Join-Path $PSScriptRoot $name), $utf8)
    $match = [regex]::Match($raw, 'globalThis\.' + [regex]::Escape($variable) + '\s*=\s*([\s\S]*);\s*$')
    if (!$match.Success) { throw "Invalid index: $name" }
    # Keep case-sensitive keys: "bagoly" and "Bagoly" are distinct phrases.
    return ,($json.DeserializeObject($match.Groups[1].Value))
}
function Save-Index($name, $variable, $data) {
    $dest = Join-Path $PSScriptRoot $name
    $tmp = "$dest.tmp"
    [IO.File]::WriteAllText($tmp, ('globalThis.' + $variable + '=' + (ConvertTo-Json -InputObject $data -Depth 10 -Compress) + ";`n"), $utf8)
    if ([IO.File]::Exists($dest)) { [IO.File]::Replace($tmp, $dest, [NullString]::Value) }
    else { [IO.File]::Move($tmp, $dest) }
}
function Get-Clip($voice, $file) {
    return ('quiz-audio-neural/' + $voice + '/' + [IO.Path]::GetFileNameWithoutExtension($file) + '.mp3')
}
function Test-Mp3($file) {
    if (![IO.File]::Exists($file)) { return $false }
    $bytes = [IO.File]::ReadAllBytes($file)
    return ($bytes.Length -gt 1000 -and (([Text.Encoding]::ASCII.GetString($bytes,0,3) -eq 'ID3') -or ($bytes[0] -eq 255 -and ($bytes[1] -band 224) -eq 224)))
}
$index = Read-Index 'quiz-audio-index.js' 'QuizAudioIndex'
$sprint14 = Read-Index 'sprint14-phrases.js' 'Sprint14Phrases'
$navPhrases = $json.DeserializeObject([IO.File]::ReadAllText((Join-Path $PSScriptRoot 'child-nav-phrases.json'), $utf8))
$navCount = ($navPhrases.Values | ForEach-Object { $_['text'].Length } | Measure-Object -Sum).Sum
$sprint14Count = ($sprint14.Values | ForEach-Object { $_['text'].Length } | Measure-Object -Sum).Sum
$samples = Read-Index 'quiz-voice-samples.js' 'QuizVoiceSamples'
$seen = New-Object 'System.Collections.Generic.HashSet[string]' ([StringComparer]::Ordinal)
$sampleTexts = @($samples | ForEach-Object { $_['parts'] } | Where-Object { $seen.Add([string]$_) })
foreach ($phrase in $sampleTexts) { if (!$index.ContainsKey($phrase)) { throw "Sample missing from original index: $phrase" } }
$sampleCount = ($sampleTexts | ForEach-Object Length | Measure-Object -Sum).Sum
$fullCount = ($index.Keys | ForEach-Object Length | Measure-Object -Sum).Sum
Write-Host "Sample: $($sampleTexts.Count) clips, $sampleCount characters. Full: $($index.Count) clips, $fullCount characters."
Write-Host "Sprint 14: $($sprint14.Count) clips, $sprint14Count characters."
Write-Host "Gyerekmenu: $($navPhrases.Count) clips, $navCount characters."
if ($Estimate) { exit 0 }
Write-Host '1 - Hangproba (negy korosztaly)'
Write-Host '2 - Teljes hangbank (csak meghallgatott es jovahagyott hanghoz)'
Write-Host '3 - Sprint 14: jatekszabalyok es dicseretek (Maria, csak a 8 uj hang)'
Write-Host '4 - Gyerekmenu: Maria navigacios hangok'
$mode = if ($Navigation) { '4' } else { Read-Host 'Valassz 1, 2, 3 vagy 4' }
if ($mode -notin @('1','2','3','4')) { throw 'Ervenytelen valasztas' }
$voice = if ($mode -in @('3','4')) { 'WNxHBFUm0NC5fojx98kr' } else { (Read-Host 'ElevenLabs Voice ID (Enter = Maria)').Trim() }
if (!$voice) { $voice = 'WNxHBFUm0NC5fojx98kr' }
if ($voice -notmatch '^[A-Za-z0-9]{20,40}$') { throw 'Ervenytelen Voice ID' }
if ($mode -eq '2') {
    foreach ($phrase in $sampleTexts) {
        if (!(Test-Mp3 (Join-Path $PSScriptRoot (Get-Clip $voice $index[$phrase])))) { throw 'Eloszor keszitsd el es hallgasd meg a hangprobat (1-es opcio).' }
    }
    if ((Read-Host 'Meghallgattad es elfogadod a hangot? Ird be: IGEN') -ne 'IGEN') { exit }
}
$phrases = if ($mode -eq '1') { $sampleTexts } elseif ($mode -eq '3') { @($sprint14.Keys) } elseif ($mode -eq '4') { @($navPhrases.Keys) } else { @($index.Keys) }
$previews = Read-Index 'quiz-voice-preview-index.js' 'QuizVoicePreviewIndex'
$secret = Read-Host 'ElevenLabs API key (nem jelenik meg es nem kerul fajlba)' -AsSecureString
$ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret)
try {
    $key = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
    if (!$key) { throw 'API key missing.' }
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    $headers = @{ 'xi-api-key' = $key; Accept = 'audio/mpeg' }
    $url = "https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_128"
    $done = 0
    foreach ($phrase in $phrases) {
        $text = if ($mode -eq '3') { $sprint14[$phrase]['text'] } elseif ($mode -eq '4') { $navPhrases[$phrase]['text'] } else { $phrase }
        $sourceFile = if ($mode -eq '3') { $sprint14[$phrase]['file'] } elseif ($mode -eq '4') { $navPhrases[$phrase]['file'] } else { $index[$phrase] }
        $file = Join-Path $PSScriptRoot (Get-Clip $voice $sourceFile)
        if (!(Test-Mp3 $file)) {
            [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($file)) | Out-Null
            $body = (ConvertTo-Json -InputObject @{text=[string]$text; model_id='eleven_flash_v2_5'; language_code='hu'; apply_text_normalization='on'; voice_settings=@{stability=0.55; similarity_boost=0.75; speed=0.9}} -Depth 5 -Compress)
            $tmp = "$file.tmp"
            try {
                Invoke-WebRequest -Uri $url -Method Post -Headers $headers -ContentType 'application/json; charset=utf-8' -Body ($utf8.GetBytes($body)) -UseBasicParsing -TimeoutSec 60 -OutFile $tmp
            } catch {
                $statusCode = $_.Exception.Response.StatusCode
                if ($statusCode -and [int]$statusCode -eq 402) { throw 'ElevenLabs HTTP 402: fizetesi vagy kreditkorlat. A Voice Library hangjai az ingyenes csomagban API-n keresztul nem erhetoek el. Ellenorizd az elofizetest es a krediteket.' }
                if ($statusCode) { throw "ElevenLabs HTTP $([int]$statusCode). Ellenorizd az API-kulcsot, a hangot es a krediteket." }
                throw 'ElevenLabs connection failed. Check your internet connection.'
            }
            if (!(Test-Mp3 $tmp)) { throw 'Invalid MP3 response.' }
            if ([IO.File]::Exists($file)) { [IO.File]::Replace($tmp, $file, [NullString]::Value) } else { [IO.File]::Move($tmp, $file) }
        }
        $done++
        Write-Progress -Activity 'ElevenLabs hanggeneralas' -Status "$done / $($phrases.Count)" -PercentComplete (100*$done/$phrases.Count)
        if ($done % 25 -eq 0 -or $done -eq $phrases.Count) { Write-Host "$done / $($phrases.Count)" }
    }
    Write-Progress -Activity 'ElevenLabs hanggeneralas' -Completed
    if ($mode -eq '4') {
        $newIndex = New-Object 'System.Collections.Generic.Dictionary[string,object]' ([StringComparer]::Ordinal)
        foreach ($id in $navPhrases.Keys) {
            $relative = Get-Clip $voice $navPhrases[$id]['file']
            if (!(Test-Mp3 (Join-Path $PSScriptRoot $relative))) { throw 'Incomplete child navigation pack; original remains active.' }
            $newIndex[$id] = $relative
        }
        Save-Index 'child-nav-index.js' 'ChildNavNeuralIndex' $newIndex
        Write-Host 'Maria navigacios hangok aktivalva. Nyisd meg ujra a KidsBuzzQuiz.html fajlt.'
        return
    }
    if ($mode -eq '3') {
        $newIndex = New-Object 'System.Collections.Generic.Dictionary[string,object]' ([StringComparer]::Ordinal)
        foreach ($id in $sprint14.Keys) {
            $relative = Get-Clip $voice $sprint14[$id]['file']
            if (!(Test-Mp3 (Join-Path $PSScriptRoot $relative))) { throw 'Incomplete Sprint 14 pack; original remains active.' }
            $newIndex[$id] = $relative
        }
        Save-Index 'sprint14-neural-index.js' 'Sprint14NeuralIndex' $newIndex
        Write-Host 'Sprint 14 hangok aktivalva. Nyisd meg ujra a KidsBuzzQuiz.html fajlt.'
        return
    }
    $preview = New-Object 'System.Collections.Generic.Dictionary[string,object]' ([StringComparer]::Ordinal)
    foreach ($phrase in $sampleTexts) { $preview[$phrase] = Get-Clip $voice $index[$phrase] }
    $previews[$voice] = $preview
    Save-Index 'quiz-voice-preview-index.js' 'QuizVoicePreviewIndex' $previews
    if ($mode -eq '2') {
        $newIndex = New-Object 'System.Collections.Generic.Dictionary[string,object]' ([StringComparer]::Ordinal)
        foreach ($phrase in $index.Keys) {
            $relative = Get-Clip $voice $index[$phrase]
            if (!(Test-Mp3 (Join-Path $PSScriptRoot $relative))) { throw 'Incomplete voice pack; original remains active.' }
            $newIndex[$phrase] = $relative
        }
        Save-Index 'quiz-neural-index.js' 'QuizNeuralIndex' $newIndex
        Write-Host 'ElevenLabs hang aktivalva. Nyisd meg ujra a KidsBuzzQuiz.html fajlt.'
    } else {
        Write-Host 'Hangproba elkeszult.'
        Start-Process (Join-Path $PSScriptRoot 'quiz-voice-preview.html')
    }
} finally {
    $key = $null
    $headers = $null
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
    $secret.Dispose()
}

