[CmdletBinding()]
param([switch]$StoreSiteAccess, [switch]$NoBrowser)
$ErrorActionPreference = 'Stop'
$startUrl = 'http://127.0.0.1:5533/connect?start=1'
$process = $null
$siteUrl = 'https://lwiki.cosmicgiant128.chatgpt.site'
$homePath = Join-Path $PSScriptRoot '.device'
$secretPath = Join-Path $homePath 'site-access.xml'
New-Item -ItemType Directory -Path $homePath -Force | Out-Null

if ($StoreSiteAccess) {
    $secret = [System.Security.SecureString]::new()
    Write-Host 'A privát Sites hozzáférésére vár. A bevitel rejtett.'
    while ($true) {
        $key = [Console]::ReadKey($true)
        if ($key.Key -eq [ConsoleKey]::Enter) { break }
        if ($key.Key -eq [ConsoleKey]::Backspace) {
            if ($secret.Length) { $secret.RemoveAt($secret.Length - 1) }
        } elseif (-not [char]::IsControl($key.KeyChar)) { $secret.AppendChar($key.KeyChar) }
    }
    if ($secret.Length -lt 12) { throw 'A szolgáltatáshozzáférés hiányos.' }
    $secret.MakeReadOnly()
    Export-Clixml -InputObject $secret -LiteralPath $secretPath
    $secret.Dispose()
    Write-Host 'A Sites hozzáférést a Windows ehhez a felhasználóhoz kötve eltárolta.'
    return
}

function Test-LWikiDevice {
    try {
        $reply = Invoke-RestMethod -Uri 'http://127.0.0.1:5533/ready' -TimeoutSec 1 -UseBasicParsing
        return $reply.app -eq 'lwiki-ai'
    } catch { return $false }
}

if (-not (Test-LWikiDevice)) {
    if (-not (Test-Path -LiteralPath $secretPath)) {
        throw 'Az eszköz Sites hozzáférése még nincs beállítva.'
    }
    $node = (Get-Command node.exe -ErrorAction Stop).Source
    $version = [version]((& $node --version).TrimStart('v'))
    if ($version -lt [version]'22.12') { throw 'Az indításhoz Node.js 22.12 vagy újabb verzió szükséges.' }
    $env:LWIKI_DEVICE_DIR = $homePath
    if (-not (Test-Path -LiteralPath (Join-Path $homePath 'devkit/dist/oauth.js'))) {
        Write-Host 'Az első indításhoz előkészítem a ChatGPT-bejelentkezést.'
        & $node (Join-Path $PSScriptRoot 'bootstrap.mjs')
        if ($LASTEXITCODE -ne 0) { throw 'A ChatGPT-bejelentkezés előkészítése sikertelen.' }
    }
    $secret = Import-Clixml -LiteralPath $secretPath
    $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret)
    try {
        $env:LWIKI_SITES_ACCESS = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
        $launch = @{
            FilePath=$node
            ArgumentList=@('start.mjs',$siteUrl)
            WorkingDirectory=$PSScriptRoot
            WindowStyle='Hidden'
            RedirectStandardOutput=(Join-Path $homePath 'latest.log')
            RedirectStandardError=(Join-Path $homePath 'latest-error.log')
            PassThru=$true
        }
        $process = Start-Process @launch
    } finally {
        Remove-Item Env:LWIKI_SITES_ACCESS -ErrorAction SilentlyContinue
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
        $secret.Dispose()
    }
    $ready = $false
    for ($attempt=0; $attempt -lt 15; $attempt++) {
        if (Test-LWikiDevice) { $ready=$true; break }
        if ($process.HasExited) { break }
        Start-Sleep -Milliseconds 400
    }
    if (-not $ready) {
        throw "Az AI-eszköz nem tudott elindulni. A napló: $(Join-Path $homePath 'latest-error.log')"
    }
}

Write-Host 'Az LWiki AI-eszköz fut. Az eszköz leállításához zárd be ezt az ablakot.'
if (-not $NoBrowser) {
    Write-Host "A ChatGPT-bejelentkezés címe $startUrl"
    try {
        Start-Process -FilePath $startUrl -ErrorAction Stop
    } catch {
        Write-Warning 'Az alapértelmezett böngésző nem nyílt meg. Nyisd meg a fenti címet abban a böngészőben, ahol az LWiki nyitva van.'
    }
}
if ($process) {
    $process.WaitForExit()
    if ($process.ExitCode -ne 0) {
        throw "Az AI-eszköz leállt. A napló: $(Join-Path $homePath 'latest-error.log')"
    }
}
