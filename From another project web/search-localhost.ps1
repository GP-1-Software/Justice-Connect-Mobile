# Search for localhost in all source files
$searchPath = "src"
$patterns = @("localhost:5000", "localhost:3000", "http://localhost", "https://localhost")

Write-Host "Searching for localhost references in $searchPath..." -ForegroundColor Cyan
Write-Host ""

$foundAny = $false

foreach ($pattern in $patterns) {
    Write-Host "Searching for: $pattern" -ForegroundColor Yellow
    
    $files = Get-ChildItem -Path $searchPath -Include "*.js","*.jsx","*.ts","*.tsx" -Recurse -ErrorAction SilentlyContinue
    
    foreach ($file in $files) {
        $lineNumber = 0
        $content = Get-Content $file.FullName
        
        foreach ($line in $content) {
            $lineNumber++
            if ($line -match $pattern) {
                $foundAny = $true
                Write-Host "  Found in: $($file.FullName)" -ForegroundColor Red
                Write-Host "  Line $lineNumber : $line" -ForegroundColor White
                Write-Host ""
            }
        }
    }
}

if (-not $foundAny) {
    Write-Host "No localhost references found!" -ForegroundColor Green
} else {
    Write-Host "Found localhost references above" -ForegroundColor Red
}
