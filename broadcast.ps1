# 🚀 PowerShell скрипт для отправки рассылок
# Использование:
# .\broadcast.ps1 -Message "Текст рассылки"
# .\broadcast.ps1 -Message "Текст рассылки" -Type all
# .\broadcast.ps1 -Message "Текст рассылки" -Type users -UserIds "123,456,789"

param(
    [Parameter(Mandatory=$true)]
    [string]$Message,
    
    [string]$Type = "all",
    
    [string]$UserIds = ""
)

# Конфигурация
$API_URL = "https://xn--b1agbi5aba5aq.shop/api"
# $API_URL = "http://localhost:5000/api"
$ADMIN_ID = "5038435363"

Write-Host "📢 Broadcast CLI" -ForegroundColor Cyan
Write-Host "================" -ForegroundColor Cyan
Write-Host ""

# Валидация
if ($Message.Length -eq 0) {
    Write-Host "❌ Ошибка: сообщение не может быть пустым" -ForegroundColor Red
    exit 1
}

if ($Message.Length -gt 4096) {
    Write-Host "❌ Ошибка: сообщение не может быть длиннее 4096 символов (сейчас: $($Message.Length))" -ForegroundColor Red
    exit 1
}

if ($Type -eq "users" -and [string]::IsNullOrEmpty($UserIds)) {
    Write-Host "❌ Ошибка: для типа 'users' укажите -UserIds" -ForegroundColor Red
    exit 1
}

# Подготавливаем данные
Write-Host "📤 Отправка рассылки:" -ForegroundColor Yellow
Write-Host "   Тип: $($Type -eq 'all' ? 'Все пользователи' : 'Выбранные пользователи')" -ForegroundColor White
Write-Host "   Сообщение: $($Message.Substring(0, [Math]::Min(50, $Message.Length)))$(if ($Message.Length -gt 50) { '...' })" -ForegroundColor White
Write-Host "   Длина: $($Message.Length)/4096 символов" -ForegroundColor White
Write-Host ""

$body = @{
    type = $Type
    message = $Message
} | ConvertTo-Json

if ($Type -eq "users") {
    $ids = $UserIds -split ',' | % { [int]$_.Trim() } | Where-Object { $_ -gt 0 }
    if ($ids.Count -eq 0) {
        Write-Host "❌ Ошибка: некорректные ID пользователей" -ForegroundColor Red
        exit 1
    }
    $body = @{
        type = "users"
        userIds = @($ids)
        message = $Message
    } | ConvertTo-Json
    Write-Host "   Пользователи: $($ids.Count) шт." -ForegroundColor White
    Write-Host ""
}

Write-Host "⏳ Отправляю запрос на сервер..." -ForegroundColor Yellow
Write-Host ""

try {
    $headers = @{
        "Content-Type" = "application/json"
        "X-Telegram-Admin-Id" = $ADMIN_ID
    }

    $response = Invoke-RestMethod `
        -Uri "$API_URL/broadcast/send" `
        -Method POST `
        -Headers $headers `
        -Body $body `
        -ContentType "application/json" `
        -TimeoutSec 30

    if ($response.success) {
        Write-Host "✅ Рассылка отправлена успешно!" -ForegroundColor Green
        Write-Host ""
        Write-Host "📊 Результаты:" -ForegroundColor Cyan
        Write-Host "   ✓ Отправлено: $($response.sent) сообщений" -ForegroundColor Green
        Write-Host "   ✗ Ошибок: $($response.failed)" -ForegroundColor Yellow
        Write-Host "   📋 Всего: $($response.total)" -ForegroundColor White
        
        if ($response.errors -and $response.errors.Count -gt 0) {
            Write-Host ""
            Write-Host "⚠️  Ошибки:" -ForegroundColor Yellow
            foreach ($error in $response.errors) {
                Write-Host "   - $error" -ForegroundColor Yellow
            }
        }
    } else {
        Write-Host "❌ Ошибка: $($response.error)" -ForegroundColor Red
        exit 1
    }
} catch {
    Write-Host "❌ Ошибка подключения:" -ForegroundColor Red
    Write-Host "   $_" -ForegroundColor Red
    
    if ($_.Exception.Response) {
        $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
        $errorBody = $reader.ReadToEnd()
        Write-Host "   Ответ: $errorBody" -ForegroundColor Red
    }
    exit 1
}
