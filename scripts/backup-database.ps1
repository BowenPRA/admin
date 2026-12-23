# Full copy of The Current's Supabase database, made with pg_dump.
#
# First time (once per laptop):
#   powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\sbowe\admin\scripts\backup-database.ps1" -SetUp
# Every backup after that:
#   powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\sbowe\admin\scripts\backup-database.ps1"
#
# -SetUp asks for the Session pooler connection string (Supabase > Connect > Direct) and
# the database password, which it tries against the database (three tries) before saving.
# The password is saved encrypted for this Windows user only
# (%APPDATA%\PRA\the-current-database.json), never in the repository.
#
# Each run writes the-current-YYYY-MM-DD-HHmm.dump (pg_dump custom format) to -Folder,
# reads the whole copy back with pg_restore, checks that adm_students is in it, and adds a
# line to backup-log.txt (OK or FAILED, whatever went wrong). Every copy is kept
# (about 2 MB each in October 2026); -Keep 30 would keep only the newest 30. The handbook chapter "Behind the scenes" says how to read a copy back.
# The result is also written into The Current, for the line on Bowen's Home page (Save-Note).
# Needs PostgreSQL 18's command-line tools (C:\Program Files\PostgreSQL\18\bin).
# Plain ASCII on purpose: Windows PowerShell 5.1 reads files without a BOM as ANSI.

param(
  [switch]$SetUp,
  [string]$Folder = 'C:\Users\sbowe\PRA Backups\Database',
  [int]$Keep = 0,
  [int]$RetrySeconds = 60
)

$ErrorActionPreference = 'Stop'
$configPath = Join-Path $env:APPDATA 'PRA\the-current-database.json'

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

function Set-PgPassword([Security.SecureString]$secure) {
  $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
  try { $env:PGPASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr) }
  finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr) }
}

# Writes how this run ended where Bowen's Home page in The Current reads it (adm_settings, key
# 'backups'; src/lib/backups.js). It comes last, after the log line, and whatever goes wrong here
# is only a line in the log: it never changes the result of the backup.
function Save-Note([bool]$ok) {
  try {
    if (-not $config -or -not $env:PGPASSWORD) { return } # it stopped before it could reach the database
    $said = if ($ok) { "'ok', true, 'good_at', now()" } else { "'ok', false" }
    # No double quotes in the SQL: Windows PowerShell does not pass them through to psql.
    $sql = "insert into public.adm_settings as s (key, value) values ('backups', jsonb_build_object('database', jsonb_build_object('at', now(), $said))) " +
           "on conflict (key) do update set updated_at = now(), value = coalesce(s.value, '{}') || jsonb_build_object('database', coalesce(s.value -> 'database', '{}') || (excluded.value -> 'database'))"
    $note = Invoke-Native (Find-PgTool 'psql') @('--no-password', '--no-psqlrc', '--quiet', '--dbname', $config.url, '--command', $sql)
    if ($note.Code -ne 0) { throw ($note.Output -join ' ') }
  }
  catch {
    try { Write-Log "NOTE    the Home page of The Current could not be told: $(($_.Exception.Message -split "`n")[0])" } catch { }
  }
}

$env:PGSSLMODE = 'require'
$env:PGCONNECT_TIMEOUT = '20'

if ($SetUp) {
  Write-Host 'In Supabase open the project, click Connect at the top, choose Direct, then'
  Write-Host 'Session pooler, and copy the string. Paste it as it is, with [YOUR-PASSWORD] still in it.'
  $uri = (Read-Host 'Connection string').Trim()
  $m = [regex]::Match($uri, '^postgres(?:ql)?://([^:@/]+)(?::([^@]*))?@([^/]+)/([^?]+)')
  if (-not $m.Success) { throw 'That does not look like a postgresql:// connection string.' }
  $user = $m.Groups[1].Value
  $hostPort = $m.Groups[3].Value
  $database = $m.Groups[4].Value
  if ($hostPort -notmatch ':5432$') { Write-Warning 'The Session pooler uses port 5432. Check you copied the Session pooler string, not Transaction pooler (6543).' }
  $url = "postgresql://$user@$hostPort/$database"
  $psql = Find-PgTool 'psql'

  # Each password is tried against the database before it is saved. Supabase blocks a
  # computer for a while after repeated wrong passwords, so three tries, then reset it.
  $secure = $null
  for ($try = 1; $try -le 3 -and -not $secure; $try++) {
    $candidate = Read-Host "Database password (try $try of 3)" -AsSecureString
    Set-PgPassword $candidate
    $test = Invoke-Native $psql @('--no-password', '--no-psqlrc', '--tuples-only', '--dbname', $url, '--command', 'select 1')
    Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
    if ($test.Code -eq 0) { $secure = $candidate; Write-Host 'Password accepted.' -ForegroundColor Green }
    elseif (($test.Output -join ' ') -match 'password authentication failed|wrong password|invalid password') { Write-Host 'Wrong password.' -ForegroundColor Yellow }
    else {
      throw ("Could not reach the database:`n{0}`nAfter several wrong passwords Supabase blocks the computer for a while; Database > Settings > Network Bans lifts it." -f ($test.Output -join "`n"))
    }
  }
  if (-not $secure) {
    Write-Host 'Nothing saved. Reset the password in Supabase (Database > Settings > Reset database password) and run -SetUp again.' -ForegroundColor Red
    exit 1
  }
  $config = [ordered]@{
    url      = $url
    password = ($secure | ConvertFrom-SecureString)
    saved    = (Get-Date -Format 'yyyy-MM-dd HH:mm')
  }
  New-Item -ItemType Directory -Force -Path (Split-Path $configPath) | Out-Null
  $config | ConvertTo-Json | Set-Content -Path $configPath -Encoding ASCII
  Write-Host "Saved for this Windows user in $configPath. Now run the script without -SetUp to make a backup."
  exit 0
}

New-Item -ItemType Directory -Force -Path $Folder | Out-Null
$name = 'the-current-{0}.dump' -f (Get-Date -Format 'yyyy-MM-dd-HHmm')
$target = Join-Path $Folder $name
$partial = "$target.partial"

try {
  # In the try, so that a missing or unreadable saved connection is in the log too.
  if (-not (Test-Path $configPath)) { throw 'No saved connection. Run this script once with -SetUp.' }
  $config = Get-Content $configPath -Raw | ConvertFrom-Json
  Set-PgPassword (ConvertTo-SecureString $config.password)
  $pgDump = Find-PgTool 'pg_dump'
  $pgRestore = Find-PgTool 'pg_restore'

  # A run that was cut off (the laptop shut down, the task was stopped) leaves only its
  # half-written copy and no line in the log. Say so here, and clear it away.
  foreach ($f in @(Get-ChildItem $Folder -Filter 'the-current-*.dump.partial' | Where-Object { $_.LastWriteTime -lt (Get-Date).AddHours(-12) })) {
    Remove-Item $f.FullName
    Write-Log "FAILED  $($f.Name -replace '\.partial$', '')  cut off before it finished"
  }

  Write-Host "Copying the database to $target ..."
  # The noon run often starts while the laptop is still waking up and has no network yet
  # ("could not translate host name"), and a connection can drop half-way ("server closed the
  # connection unexpectedly"), so those are retried every minute, five times. So is a pg_dump
  # that stopped without a word. A wrong password is not: Supabase blocks repeated tries.
  $dropped = 'could not translate host name|server closed the connection|could not connect|connection refused|connection reset|timed? ?out|network is unreachable|no connection to the server|SSL (SYSCALL|connection)'
  for ($try = 1; $try -le 6; $try++) {
    $dump = Invoke-Native $pgDump @('--format=custom', '--no-password', '--dbname', $config.url, '--file', $partial)
    $said = $dump.Output -join ' '
    if ($dump.Code -eq 0 -or $said -match 'password' -or ($said.Trim() -and $said -notmatch $dropped)) { break }
    if ($try -lt 6) { Write-Host "No network, or the connection dropped; trying again in a minute ($try of 5)."; Start-Sleep -Seconds $RetrySeconds }
  }
  if ($dump.Code -ne 0 -or -not (Test-Path $partial)) {
    throw ("pg_dump failed (exit {0}):`n{1}" -f $dump.Code, ($dump.Output -join "`n"))
  }

  # A copy only counts once pg_restore has read all of it. --list alone reads only the table of
  # contents at the front, and passes a copy that is cut short or damaged further in.
  $list = Invoke-Native $pgRestore @('--list', $partial)
  if ($list.Code -ne 0) { throw ("The copy could not be read back:`n{0}" -f ($list.Output -join "`n")) }
  $whole = Invoke-Native $pgRestore @('--file=NUL', $partial)
  if ($whole.Code -ne 0) { throw ("The copy is damaged and could not be read to the end:`n{0}" -f ($whole.Output -join "`n")) }
  $tables = @($list.Output | Where-Object { $_ -match ' TABLE DATA ' }).Count
  if (-not ($list.Output -match ' TABLE DATA public adm_students ')) { throw "The copy has no adm_students table ($tables tables with data). Is this the right database?" }
  Move-Item -Path $partial -Destination $target

  $mb = [math]::Round((Get-Item $target).Length / 1MB, 1)
  $line = "OK      $name  $mb MB  $tables tables with data"
  if ($dump.Output) { $line += "  (pg_dump said: " + (($dump.Output | Select-Object -First 3) -join ' | ') + ')' }
  Write-Log $line
  Write-Host "Done: $mb MB, $tables tables with data."
  Save-Note $true

  if ($Keep -gt 0) {
    $old = @(Get-ChildItem $Folder -Filter 'the-current-*.dump' | Sort-Object Name -Descending | Select-Object -Skip $Keep)
    foreach ($f in $old) { Remove-Item $f.FullName; Write-Log "Removed $($f.Name) (keeping the newest $Keep)" }
  }
}
catch {
  if (Test-Path $partial) { Remove-Item $partial }
  $reason = (($_.Exception.Message -split "`n") | Select-Object -First 2) -join ' | '
  Write-Log "FAILED  $name  $reason"
  Write-Host $_.Exception.Message -ForegroundColor Red
  # Not after a refused password: Supabase blocks a computer that tries it again.
  if ($_.Exception.Message -notmatch 'password') { Save-Note $false }
  exit 1
}
finally {
  Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
}
