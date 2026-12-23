# Copy of the files in The Current's Supabase Storage buckets (photos, proof of payment,
# enrollment documents, task attachments, newsletter photos), beside the database copy.
#
# First time (once per laptop, after backup-database.ps1 -SetUp):
#   powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\sbowe\admin\scripts\backup-files.ps1" -SetUp
# Every backup after that:
#   powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\sbowe\admin\scripts\backup-files.ps1"
#
# -SetUp asks for a secret key made for this backup alone (Supabase > Project Settings >
# API Keys > New secret key), tries it against Storage (three tries) and saves it encrypted
# for this Windows user only (%APPDATA%\PRA\the-current-files.json), never in the repository.
#
# The list of files comes from storage.objects through the database copy's saved connection
# (%APPDATA%\PRA\the-current-database.json); the files come through the Storage API with the
# key. Every bucket is copied, to -Folder\<bucket>\<path>. A local file carries its Supabase
# date, so later runs fetch only new or changed files. Nothing local is ever deleted: a file
# deleted in Supabase stays, and when a file changes, the older copy is kept beside it as
# <name>.before-YYYY-MM-DD-HHmm.<ext>. Each run checks every file in storage.objects against
# the folder and adds one line per bucket to backup-log.txt; a run that could not start, or
# found no files at all, adds a FAILED line.
# The result is also written into The Current, for the line on Bowen's Home page (Save-Note).
# Needs PostgreSQL 18's command-line tools (C:\Program Files\PostgreSQL\18\bin).
# Plain ASCII on purpose: Windows PowerShell 5.1 reads files without a BOM as ANSI.

param(
  [switch]$SetUp,
  [string]$Folder = 'C:\Users\sbowe\PRA Backups\Files',
  [int]$RetrySeconds = 60
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$dbConfigPath = Join-Path $env:APPDATA 'PRA\the-current-database.json'
$configPath = Join-Path $env:APPDATA 'PRA\the-current-files.json'
# Supabase refuses a secret key sent with a browser's user agent; PowerShell's own contains "Mozilla".
$agent = 'PRA-file-backup'

function Find-PgTool([string]$name) {
  $found = Get-ChildItem 'C:\Program Files\PostgreSQL\*\bin' -Filter "$name.exe" -Recurse -ErrorAction SilentlyContinue |
    Sort-Object { [int]($_.FullName -replace '^.*\\PostgreSQL\\(\d+)\\.*$', '$1') } -Descending |
    Select-Object -First 1
  if (-not $found) { throw "$name.exe not found. Install PostgreSQL 18's command-line tools first (see the handbook, Behind the scenes > Backups)." }
  $found.FullName
}

# Runs a native program and returns its exit code and output. Windows PowerShell turns
# a program's stderr lines into errors, so 'Stop' must not apply here.
function Invoke-Native([string]$exe, [string[]]$argList) {
  $ErrorActionPreference = 'Continue'
  $output = & $exe @argList 2>&1 | ForEach-Object { "$_" }
  @{ Code = $LASTEXITCODE; Output = $output }
}

function Write-Log([string]$line) {
  Add-Content -Path (Join-Path $Folder 'backup-log.txt') -Value ("{0}  {1}" -f (Get-Date -Format 'yyyy-MM-dd HH:mm'), $line)
}

function Get-PlainText([Security.SecureString]$secure) {
  $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
  try { [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr) }
  finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr) }
}

# Writes how this run ended where Bowen's Home page in The Current reads it (adm_settings, key
# 'backups'; src/lib/backups.js). It comes last, after the log line, and whatever goes wrong here
# is only a line in the log: it never changes the result of the backup.
function Save-Note([bool]$ok) {
  try {
    if (-not $dbConfig) { return } # no connection to write it through
    $env:PGPASSWORD = Get-PlainText (ConvertTo-SecureString $dbConfig.password)
    $env:PGSSLMODE = 'require'
    $env:PGCONNECT_TIMEOUT = '20'
    $said = if ($ok) { "'ok', true, 'good_at', now()" } else { "'ok', false" }
    # No double quotes in the SQL: Windows PowerShell does not pass them through to psql.
    $sql = "insert into public.adm_settings as s (key, value) values ('backups', jsonb_build_object('files', jsonb_build_object('at', now(), $said))) " +
           "on conflict (key) do update set updated_at = now(), value = coalesce(s.value, '{}') || jsonb_build_object('files', coalesce(s.value -> 'files', '{}') || (excluded.value -> 'files'))"
    $note = Invoke-Native (Find-PgTool 'psql') @('--no-password', '--no-psqlrc', '--quiet', '--dbname', $dbConfig.url, '--command', $sql)
    if ($note.Code -ne 0) { throw ($note.Output -join ' ') }
  }
  catch {
    try { Write-Log "NOTE    the Home page of The Current could not be told: $(($_.Exception.Message -split "`n")[0])" } catch { }
  }
  finally { Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue }
}

# A run that cannot start says so in the log as well: the scheduled run has nobody watching it.
function Stop-Run([string]$why) {
  Write-Host $why -ForegroundColor Red
  if (-not $SetUp) {
    New-Item -ItemType Directory -Force -Path $Folder | Out-Null
    Write-Log "FAILED  $why"
    Save-Note $false
  }
  exit 1
}

# The Storage address comes from the database connection: postgres.<project>@... or db.<project>.supabase.co.
if (-not (Test-Path $dbConfigPath)) { Stop-Run 'No saved database connection. Run backup-database.ps1 once with -SetUp first.' }
$dbConfig = Get-Content $dbConfigPath -Raw | ConvertFrom-Json
$m = [regex]::Match($dbConfig.url, '^postgres(?:ql)?://(?:postgres\.([a-z0-9]+)@|[^@]*@db\.([a-z0-9]+)\.supabase\.co)')
if (-not $m.Success) { Stop-Run 'Cannot tell the Supabase project from the saved database connection. Run backup-database.ps1 with -SetUp again.' }
$project = $m.Groups[1].Value + $m.Groups[2].Value
$storage = "https://$project.supabase.co/storage/v1"

function Get-Headers([string]$key) { @{ apikey = $key; Authorization = "Bearer $key" } }

if ($SetUp) {
  Write-Host 'In Supabase open the project, then Project Settings > API Keys. Under Secret keys click'
  Write-Host 'New secret key, name it laptop_backup, create it, and copy it. Typing does not show.'
  $secure = $null
  for ($try = 1; $try -le 3 -and -not $secure; $try++) {
    $candidate = Read-Host "Secret key (try $try of 3)" -AsSecureString
    try {
      $buckets = Invoke-RestMethod -Uri "$storage/bucket" -Headers (Get-Headers (Get-PlainText $candidate)) -UserAgent $agent
      $secure = $candidate
      Write-Host ("Key accepted. It can see {0} buckets." -f @($buckets).Count) -ForegroundColor Green
    }
    catch {
      $status = 0
      if ($_.Exception.Response) { $status = [int]$_.Exception.Response.StatusCode }
      if ($status -in 400, 401, 403) { Write-Host 'That key was not accepted.' -ForegroundColor Yellow }
      else { throw "Could not reach Supabase Storage: $($_.Exception.Message)" }
    }
  }
  if (-not $secure) {
    Write-Host 'Nothing saved. Check you copied the whole secret key (it starts sb_secret_) and run -SetUp again.' -ForegroundColor Red
    exit 1
  }
  $config = [ordered]@{
    project = $project
    key     = ($secure | ConvertFrom-SecureString)
    saved   = (Get-Date -Format 'yyyy-MM-dd HH:mm')
  }
  New-Item -ItemType Directory -Force -Path (Split-Path $configPath) | Out-Null
  $config | ConvertTo-Json | Set-Content -Path $configPath -Encoding ASCII
  Write-Host "Saved for this Windows user in $configPath. Now run the script without -SetUp to make a backup."
  exit 0
}

if (-not (Test-Path $configPath)) { Stop-Run 'No saved key. Run this script once with -SetUp.' }
$config = Get-Content $configPath -Raw | ConvertFrom-Json
New-Item -ItemType Directory -Force -Path $Folder | Out-Null
$listFile = Join-Path $env:TEMP ('pra-storage-objects-{0}.csv' -f $PID)

try {
  # 1. The list of files, from the database.
  $env:PGPASSWORD = Get-PlainText (ConvertTo-SecureString $dbConfig.password)
  $env:PGSSLMODE = 'require'
  $env:PGCONNECT_TIMEOUT = '20'
  $env:PGCLIENTENCODING = 'UTF8'
  # No double quotes in the SQL: Windows PowerShell does not pass them through to psql.
  $sql = "select bucket_id, name, (metadata->>'size')::bigint as size, " +
         "to_char(coalesce(updated_at, created_at) at time zone 'UTC', 'YYYY-MM-DD HH24:MI:SS') as updated " +
         "from storage.objects order by bucket_id, name"
  # No network yet, or a dropped connection: tried again every minute, five times, as in backup-database.ps1.
  $psql = Find-PgTool 'psql'
  $dropped = 'could not translate host name|server closed the connection|could not connect|connection refused|connection reset|timed? ?out|network is unreachable|no connection to the server|SSL (SYSCALL|connection)'
  for ($try = 1; $try -le 6; $try++) {
    $list = Invoke-Native $psql @('--no-password', '--no-psqlrc', '--csv', '--dbname', $dbConfig.url, '--command', $sql, '--output', $listFile)
    $said = $list.Output -join ' '
    if ($list.Code -eq 0 -or $said -match 'password' -or $said -notmatch $dropped) { break }
    if ($try -lt 6) { Write-Host "No network, or the connection dropped; trying again in a minute ($try of 5)."; Start-Sleep -Seconds $RetrySeconds }
  }
  Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
  if ($list.Code -ne 0) { throw ("Could not read the file list from the database:`n{0}" -f ($list.Output -join "`n")) }
  $objects = @(Get-Content $listFile -Encoding UTF8 | ConvertFrom-Csv)
  # Never "all 0 files are there": an empty list means the wrong database, or Supabase changed.
  if (-not $objects.Count) { throw 'The database listed no files at all, so nothing was checked or copied.' }
  $bucketFolder = @{}
  foreach ($o in $objects) {
    $o.size = if ($o.size) { [long]$o.size } else { -1 }
    $o.updated = [DateTime]::SpecifyKind([DateTime]::ParseExact($o.updated, 'yyyy-MM-dd HH:mm:ss', [Globalization.CultureInfo]::InvariantCulture), 'Utc')
    if (-not $bucketFolder.ContainsKey($o.bucket_id)) { $bucketFolder[$o.bucket_id] = Join-Path $Folder $o.bucket_id }
    $path = Join-Path $bucketFolder[$o.bucket_id] ($o.name -replace '/', '\')
    # A name that would land outside its bucket's folder, or that Windows cannot hold, is never written.
    $bad = $o.name -match '(^|/)\.\.?(/|$)|[<>:"|?*\\\x00-\x1f]|[ .](/|$)' -or -not $path.StartsWith($bucketFolder[$o.bucket_id] + '\')
    $o | Add-Member -NotePropertyName Path -NotePropertyValue $(if ($bad) { $null } else { $path })
  }

  # A local copy is current when it has the size and Supabase date of the file in storage.
  function Test-Current($o) {
    if (-not $o.Path -or -not (Test-Path -LiteralPath $o.Path -PathType Leaf)) { return $false }
    $item = Get-Item -LiteralPath $o.Path
    ($o.size -lt 0 -or $item.Length -eq $o.size) -and [math]::Abs(($item.LastWriteTimeUtc - $o.updated).TotalSeconds) -lt 1
  }

  # 2. Fetch what is new or changed.
  $key = Get-PlainText (ConvertTo-SecureString $config.key)
  $headers = Get-Headers $key
  try { Invoke-RestMethod -Uri "$storage/bucket" -Headers $headers -UserAgent $agent | Out-Null }
  catch {
    if ($_.Exception.Response -and [int]$_.Exception.Response.StatusCode -in 400, 401, 403) {
      throw 'Supabase refused the saved key (deleted or replaced?). Make a new secret key and run this script with -SetUp.'
    }
    throw
  }
  $todo = @($objects | Where-Object { $_.Path -and -not (Test-Current $_) })
  $fetched = @{}; $replaced = @{}; $failed = @()
  Write-Host ("{0} files in {1} buckets; {2} to fetch." -f $objects.Count, $bucketFolder.Count, $todo.Count)
  # Each file arrives under one plain name first, so no file name is ever read as a wildcard.
  $partial = Join-Path $Folder 'download.partial'
  $n = 0
  foreach ($o in $todo) {
    $n++
    if ($n % 50 -eq 0) { Write-Host "  $n of $($todo.Count)" }
    $encoded = ($o.name -split '/' | ForEach-Object { [Uri]::EscapeDataString($_) }) -join '/'
    try {
      New-Item -ItemType Directory -Force -Path (Split-Path $o.Path) | Out-Null
      for ($attempt = 1; ; $attempt++) {
        try { Invoke-WebRequest -Uri "$storage/object/$($o.bucket_id)/$encoded" -Headers $headers -UserAgent $agent -UseBasicParsing -OutFile $partial -TimeoutSec 120; break }
        catch { if ($attempt -ge 2) { throw } }
      }
      $length = (Get-Item -LiteralPath $partial).Length
      if ($o.size -ge 0 -and $length -ne $o.size) { throw "got $length bytes, expected $($o.size)" }
      if (Test-Path -LiteralPath $o.Path) {
        # The older copy stays, renamed with today's date.
        $stem = [IO.Path]::GetFileNameWithoutExtension($o.Path)
        $ext = [IO.Path]::GetExtension($o.Path)
        $old = Join-Path (Split-Path $o.Path) ('{0}.before-{1}{2}' -f $stem, (Get-Date -Format 'yyyy-MM-dd-HHmm'), $ext)
        for ($i = 2; Test-Path -LiteralPath $old; $i++) { $old = Join-Path (Split-Path $o.Path) ('{0}.before-{1}-{2}{3}' -f $stem, (Get-Date -Format 'yyyy-MM-dd-HHmm'), $i, $ext) }
        Move-Item -LiteralPath $o.Path -Destination $old
        $replaced[$o.bucket_id] = 1 + [int]$replaced[$o.bucket_id]
      }
      Move-Item -LiteralPath $partial -Destination $o.Path
      (Get-Item -LiteralPath $o.Path).LastWriteTimeUtc = $o.updated
      $fetched[$o.bucket_id] = 1 + [int]$fetched[$o.bucket_id]
    }
    catch {
      if (Test-Path -LiteralPath $partial) { Remove-Item -LiteralPath $partial }
      $failed += "$($o.bucket_id)/$($o.name): $($_.Exception.Message)"
    }
  }
  $key = $null; $headers = $null

  # 3. Check every file in storage.objects against the folder, bucket by bucket.
  $problems = 0
  foreach ($bucket in ($bucketFolder.Keys | Sort-Object)) {
    $rows = @($objects | Where-Object { $_.bucket_id -eq $bucket })
    $current = @($rows | Where-Object { Test-Current $_ })
    $mb = [math]::Round((($rows | Measure-Object size -Sum).Sum) / 1MB, 1)
    $local = @(Get-ChildItem -LiteralPath $bucketFolder[$bucket] -Recurse -File -ErrorAction SilentlyContinue | Where-Object { $_.Extension -ne '.partial' }).Count
    $extra = $local - $current.Count
    $line = '{0} of {1} files  {2} MB  ({3} fetched' -f $current.Count, $rows.Count, $mb, [int]$fetched[$bucket]
    if ($replaced[$bucket]) { $line += ", $($replaced[$bucket]) changed" }
    if ($extra -gt 0) { $line += ", $extra older or deleted kept" }
    $line += ')'
    if ($current.Count -eq $rows.Count) { Write-Log ("OK      {0,-17} {1}" -f $bucket, $line) }
    else { $problems++; Write-Log ("FAILED  {0,-17} {1}" -f $bucket, $line) }
    Write-Host ("{0,-17} {1}" -f $bucket, $line)
  }
  foreach ($o in @($objects | Where-Object { -not $_.Path })) { $failed += "$($o.bucket_id)/$($o.name): not a name Windows can hold" }
  foreach ($f in ($failed | Select-Object -First 10)) { Write-Log "FAILED  $f"; Write-Host "FAILED  $f" -ForegroundColor Red }
  if ($failed.Count -gt 10) { Write-Log ("FAILED  ...and {0} more" -f ($failed.Count - 10)) }
  Save-Note (-not ($problems -or $failed))
  if ($problems -or $failed) { exit 1 }
  Write-Host ("Done: all {0} files are in {1}." -f $objects.Count, $Folder)
}
catch {
  $reason = (($_.Exception.Message -split "`n") | Select-Object -First 2) -join ' | '
  Write-Log "FAILED  $reason"
  Write-Host $_.Exception.Message -ForegroundColor Red
  # Not after a refused password: Supabase blocks a computer that tries it again.
  if ($_.Exception.Message -notmatch 'password') { Save-Note $false }
  exit 1
}
finally {
  Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
  if (Test-Path $listFile) { Remove-Item $listFile }
}
