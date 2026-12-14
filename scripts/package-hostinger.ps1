param([string]$Version = '2026-12-14')
$ErrorActionPreference = 'Stop'
if ($Version -notmatch '^\d{4}-\d{2}-\d{2}$') { throw 'Version must use YYYY-MM-DD.' }
$root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$stage = Join-Path $root "tmp/site-release-$Version"
$zip = Join-Path $root "output/DigiTrick-Hostinger-$Version.zip"
$encoding = [Text.UTF8Encoding]::new($false)

function Write-Text([string]$Name, [string]$Value) {
    [IO.File]::WriteAllText((Join-Path $stage $Name), $Value, $encoding)
}

$include = @(
    Get-ChildItem -LiteralPath $root -File -Filter '*.html' |
        Where-Object { $_.Name -notin @('jobs-admin.html', 'apply.html') } |
        ForEach-Object Name
)
$include += @('.htaccess', 'robots.txt', 'sitemap.xml', 'contact.php', 'training-enquiry.php', 'corporate-training/index.html',
    'output/pdf/Digi-Trick-Consultancy-Brochure.pdf', 'output/pdf/Digi-Trick-Consultancy-Poster.pdf')
$include += Get-ChildItem -LiteralPath (Join-Path $root 'assets') -File -Recurse |
    Where-Object {
        $_.Extension -in @('.css','.js','.woff','.woff2','.jpg','.jpeg','.png','.webp','.ico','.svg','.gif','.webmanifest') -and
        $_.Name -ne 'jobs-data.js' -and -not ($_.Attributes -band [IO.FileAttributes]::ReparsePoint)
    } | ForEach-Object { [IO.Path]::GetRelativePath($root, $_.FullName).Replace('\','/') }

if (!(Test-Path -LiteralPath $stage)) { New-Item -ItemType Directory -Path $stage | Out-Null }
foreach ($name in $include) {
    $target = Join-Path $stage $name
    [IO.Directory]::CreateDirectory((Split-Path -Parent $target)) | Out-Null
    Copy-Item -LiteralPath (Join-Path $root $name) -Destination $target -Force
}

$jobs = [IO.File]::ReadAllText((Join-Path $stage 'jobs.html'))
$main = [IO.File]::ReadAllText((Join-Path $PSScriptRoot 'hostinger-careers.html')).TrimEnd()
if ($jobs -notmatch '<main\b') { throw 'Jobs template is missing its main section.' }
$jobs = [regex]::Replace($jobs, '(?s)<main\b[^>]*>.*?</main>', [Text.RegularExpressions.MatchEvaluator]{ param($match) $main })
$jobs = [regex]::Replace($jobs, '(?m)^[ \t]*<script src="[^"]*jobs-data\.js[^"]*"></script>\r?\n', '')
$jobs = [regex]::Replace($jobs, '(?ms)^[ \t]*<script>\s*const searchInput\s*=.*?</script>\r?\n', '')
$jobs = [regex]::Replace($jobs, '(?ms)^[ \t]*<script type="application/ld\+json">.*?</script>\r?\n', '')
$jobs = [regex]::Replace($jobs, '(?m)^[ \t]*<meta name="keywords"[^>]*>\r?\n', '')
$jobs = [regex]::Replace($jobs, '<title>[^<]*</title>', '<title>Careers &amp; Internships | Digi Trick Consultancy</title>')
$jobs = [regex]::Replace($jobs, '<meta name="description" content="[^"]*">', '<meta name="description" content="Contact Digi Trick Consultancy in Lucknow to ask about careers, internships and student training.">')
$jobs = [regex]::Replace($jobs, '<meta property="og:title" content="[^"]*">', '<meta property="og:title" content="Careers &amp; Internships | Digi Trick Consultancy">')
$jobs = [regex]::Replace($jobs, '<meta property="og:description" content="[^"]*">', '<meta property="og:description" content="Contact Digi Trick Consultancy in Lucknow to ask about careers, internships and student training.">')
if ($jobs -match 'jobs-admin\.html|apply\.html|jobs-data\.js|localStorage') { throw 'Demo Jobs code is still in the production page.' }
Write-Text 'jobs.html' $jobs

$sitemap = [IO.File]::ReadAllText((Join-Path $stage 'sitemap.xml'))
$sitemap = [regex]::Replace($sitemap, '(?m)^[ \t]*<url><loc>https://digitrick\.in/apply\.html</loc>[^\r\n]*\r?\n', '')
Write-Text 'sitemap.xml' $sitemap
[xml]$null = $sitemap

$rules = [IO.File]::ReadAllText((Join-Path $stage '.htaccess'))
$rules = $rules.Replace('RewriteEngine On', @'
RewriteEngine On

# Public launch: retired demo entry points.
RewriteRule ^jobs-admin\.html$ - [G,NC]
RewriteRule ^apply\.html$ /jobs.html [R=301,L,NC,QSD]
'@)
if ($rules -notmatch '(?m)^RewriteRule \^jobs-admin\\\.html') { throw 'Could not add retired demo rules.' }
Write-Text '.htaccess' $rules

# Only allowlisted files become ZIP entries, even if the staging folder already exists.
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$stream = [IO.File]::Open($zip, [IO.FileMode]::Create)
try {
    $archive = [IO.Compression.ZipArchive]::new($stream, [IO.Compression.ZipArchiveMode]::Create)
    try {
        foreach ($name in ($include | Sort-Object -Unique)) {
            [IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
                $archive, (Join-Path $stage $name), $name, [IO.Compression.CompressionLevel]::Optimal
            ) | Out-Null
        }
    } finally { $archive.Dispose() }
} finally { $stream.Dispose() }
$check = [IO.Compression.ZipFile]::OpenRead($zip)
try {
    foreach ($name in @('index.html','services.html','.htaccess','sitemap.xml','training-enquiry.php','corporate-training/index.html','assets/img/hero-900.webp','assets/img/hero-1600.webp','output/pdf/Digi-Trick-Consultancy-Brochure.pdf','output/pdf/Digi-Trick-Consultancy-Poster.pdf')) {
        if (!$check.GetEntry($name)) { throw "Required ZIP file missing: $name" }
    }
    if (@($check.Entries | Where-Object { $_.FullName -match '(^|/)(\.git|tmp|scripts|jobs-admin\.html|apply\.html|jobs-data\.js)(/|$)' }).Count) {
        throw 'Unexpected file in production ZIP.'
    }
    "Verified $($check.Entries.Count) files: $zip"
    "Staging directory: $stage"
} finally { $check.Dispose() }
