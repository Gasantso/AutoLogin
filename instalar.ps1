param([string]$Id,[switch]$Remover)
$ErrorActionPreference='Stop'
$key='HKCU:\Software\Google\Chrome\NativeMessagingHosts\br.local.autologin'
$dir=Join-Path $env:LOCALAPPDATA 'AutoLoginWindows'
$exe=Join-Path $dir 'Host.exe'
$file=Join-Path $dir 'host.json'
if($Remover){
 if(Test-Path $key){Remove-Item -LiteralPath $key}
 foreach($item in @($exe,$file)){if(Test-Path $item){Remove-Item -LiteralPath $item}}
 return
}
if(!$Id){$Id=Read-Host 'ID da extensao no Chrome'}
if($Id -cnotmatch '^[a-p]{32}$'){throw 'ID invalido'}
New-Item -ItemType Directory -Path $dir -Force | Out-Null
& "$env:windir\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /r:System.Web.Extensions.dll "/out:$exe" "$PSScriptRoot\Host.cs"
if($LASTEXITCODE -ne 0){throw 'Falha ao compilar'}
$config=@{name='br.local.autologin';description='AutoLogin Windows';path=$exe;type='stdio';allowed_origins=@("chrome-extension://$Id/")}
[IO.File]::WriteAllText($file,($config | ConvertTo-Json))
New-Item -Path $key -Force | Out-Null
Set-Item -Path $key -Value $file
Write-Output 'Instalado para o usuario atual.'
