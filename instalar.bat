@echo off
cd /d "%~dp0"
echo ============================================
echo  Instalando Extrator de XML de NF-e
echo ============================================
echo.

where py >nul 2>nul
if %errorlevel%==0 (
    set "PY=py -3"
) else (
    where python >nul 2>nul
    if %errorlevel%==0 (
        set "PY=python"
    ) else (
        echo ERRO: Python nao encontrado.
        echo Instale o Python em https://www.python.org/downloads/
        echo Marque a opcao "Add Python to PATH" durante a instalacao.
        pause
        exit /b 1
    )
)

echo Criando ambiente virtual...
%PY% -m venv .venv
if errorlevel 1 goto falha

echo Ativando ambiente...
call .venv\Scripts\activate.bat
if errorlevel 1 goto falha

echo Atualizando pip...
python -m pip install --upgrade pip
echo Instalando dependencias...
pip install -r requirements.txt
if errorlevel 1 goto falha

echo.
echo ============================================
echo  Instalacao concluida com sucesso!
echo  Agora execute: executar.bat
echo ============================================
pause
exit /b 0

:falha
echo.
echo ERRO: Falha na instalacao. Verifique a mensagem acima.
pause
exit /b 1
