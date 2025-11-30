@echo off
REM 🚀 Скрипт для отправки рассылки через curl (Windows)
REM Использование: broadcast.bat "Текст рассылки"
REM Или: broadcast.bat "Текст рассылки" all
REM Или: broadcast.bat "Текст рассылки" "123,456,789"

setlocal enabledelayedexpansion

set "MESSAGE=%~1"
set "TYPE=%~2"
set "IDS=%~3"

if "%MESSAGE%"=="" (
  echo ❌ Ошибка: укажите сообщение
  echo Использование: broadcast.bat "Ваше сообщение"
  echo              : broadcast.bat "Ваше сообщение" all
  echo              : broadcast.bat "Ваше сообщение" "123,456,789"
  exit /b 1
)

if "%TYPE%"=="" (
  set TYPE=all
)

REM Проверяем наличие curl
where curl >nul 2>nul
if errorlevel 1 (
  echo ❌ Ошибка: curl не установлен
  echo Установите curl или используйте PowerShell версию
  exit /b 1
)

echo 📢 Broadcast CLI
echo ================
echo.
echo 📤 Отправка рассылки:
echo    Тип: %TYPE%
echo    Сообщение: %MESSAGE%
echo.

REM API URL - измените на вашу
set "API_URL=https://xn--b1agbi5aba5aq.shop/api"
REM set "API_URL=http://localhost:5000/api"

REM Admin Telegram ID - из .env
set "ADMIN_ID=5038435363"

if "%TYPE%"=="all" (
  REM Рассылка всем
  echo ⏳ Отправляю запрос на сервер...
  curl -X POST "%API_URL%/broadcast/send" ^
    -H "Content-Type: application/json" ^
    -H "X-Telegram-Admin-Id: %ADMIN_ID%" ^
    -d "{\"type\":\"all\",\"message\":\"%MESSAGE%\"}" ^
    -w "\nHTTP Status: %%{http_code}\n"
) else (
  REM Рассылка выбранным
  echo ⏳ Отправляю запрос на сервер...
  curl -X POST "%API_URL%/broadcast/send" ^
    -H "Content-Type: application/json" ^
    -H "X-Telegram-Admin-Id: %ADMIN_ID%" ^
    -d "{\"type\":\"users\",\"userIds\":[%IDS%],\"message\":\"%MESSAGE%\"}" ^
    -w "\nHTTP Status: %%{http_code}\n"
)

echo.
pause
