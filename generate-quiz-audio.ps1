$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null=[Windows.Media.SpeechSynthesis.SpeechSynthesizer,Windows.Media.SpeechSynthesis,ContentType=WindowsRuntime]
$s=[Windows.Media.SpeechSynthesis.SpeechSynthesizer]::new()
$s.Voice=[Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | Where-Object Language -eq 'hu-HU' | Select-Object -First 1
if(!$s.Voice -or $s.Voice.Language -ne 'hu-HU'){throw 'Hungarian voice missing'}
$m=[System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.IsGenericMethod -and $_.GetParameters().Count -eq 1 } | Select-Object -First 1
$m=$m.MakeGenericMethod([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
$index=Get-Content "$env:TEMP\kids-quiz-phrases.json" -Raw -Encoding UTF8 | ConvertFrom-Json
New-Item -ItemType Directory -Force quiz-audio | Out-Null
$i=0
foreach($p in $index){
 if(!(Test-Path -LiteralPath $p.file)){
  $op=$s.SynthesizeTextToStreamAsync($p.text)
  $task=$m.Invoke($null,@($op));$task.Wait();$stream=$task.Result
  $r=[System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($stream)
  $file=[IO.File]::Create((Join-Path (Get-Location) $p.file))
  try{$r.CopyTo($file)}finally{$file.Dispose();$r.Dispose();$stream.Dispose()}
 }
 $i++;if($i%50 -eq 0){Write-Output "$i generated"}
}
Write-Output "Finished $i clips"

