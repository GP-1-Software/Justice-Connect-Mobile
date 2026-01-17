# Replace localhost:5000 with Render URL in all JS/JSX files

$files = Get-ChildItem -Path "src" -Include "*.js", "*.jsx" -Recurse | Where-Object { $_.FullName -notmatch "node_modules" }

$totalFiles = 0
$modifiedFiles = 0

foreach ($file in $files) {
    $content = Get-Content $file.FullName -Raw
    $originalContent = $content
    
    # Replace direct localhost URLs with template literal using env variable
    $content = $content -replace "'http://localhost:5000/", '`${import.meta.env.VITE_API_BASE_URL || ''https://justice-connect-mobile.onrender.com''}/'
    $content = $content -replace '"http://localhost:5000/', '`${import.meta.env.VITE_API_BASE_URL || ''https://justice-connect-mobile.onrender.com''}/'
    
    # Replace localhost in template literals
    $content = $content -replace '`http://localhost:5000/', '`${import.meta.env.VITE_API_BASE_URL || ''https://justice-connect-mobile.onrender.com''}/'
    
    # Replace import.meta.env.VITE_API_URL with VITE_API_BASE_URL
    $content = $content -replace 'import\.meta\.env\.VITE_API_URL', 'import.meta.env.VITE_API_BASE_URL'
    
    if ($content -ne $originalContent) {
        Set-Content -Path $file.FullName -Value $content -NoNewline
        $modifiedFiles++
        Write-Host "Modified: $($file.FullName)" -ForegroundColor Green
    }
    
    $totalFiles++
}

Write-Host "`nTotal files scanned: $totalFiles" -ForegroundColor Cyan
Write-Host "Files modified: $modifiedFiles" -ForegroundColor Yellow
Write-Host "Done replacing localhost references" -ForegroundColor Green
