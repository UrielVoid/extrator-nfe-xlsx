@echo off
cd /d "%~dp0"

if not exist ".venv\Scripts\python.exe" (
    echo Ambiente virtual nao encontrado.
    echo Rode "instalar.bat" primeiro.
    pause
    exit /b 1
)

call .venv\Scripts\activate.bat

echo ============================================
echo  Extrator de XML de NF-e
echo  Abra no navegador: http://127.0.0.1:8000
echo  Para encerrar: CTRL + C
echo ============================================
echo.

python -m uvicorn nf_extractor.app:app --host 127.0.0.1 --port 8000

pause
