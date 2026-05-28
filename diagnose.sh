#!/bin/bash
# ELLES Backend - Troubleshooting Script
# Быстрая диагностика проблем

echo "╔════════════════════════════════════════════════════════════╗"
echo "║     🔧 ELLES Backend - Диагностика и помощь               ║"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""

# Проверка 1: Node.js установлен
echo "✓ Проверка 1: Node.js..."
if command -v node &> /dev/null; then
    NODE_V=$(node --version)
    echo "  ✅ Node.js установлен: $NODE_V"
else
    echo "  ❌ Node.js НЕ установлен!"
    echo "     → Скачайте с https://nodejs.org"
    exit 1
fi
echo ""

# Проверка 2: npm установлен
echo "✓ Проверка 2: npm..."
if command -v npm &> /dev/null; then
    NPM_V=$(npm --version)
    echo "  ✅ npm установлен: $NPM_V"
else
    echo "  ❌ npm НЕ установлен!"
    exit 1
fi
echo ""

# Проверка 3: package.json существует
echo "✓ Проверка 3: package.json..."
if [ -f "package.json" ]; then
    echo "  ✅ package.json найден"
else
    echo "  ❌ package.json НЕ найден!"
    echo "     → Убедитесь, что находитесь в папке приложения"
    exit 1
fi
echo ""

# Проверка 4: node_modules установлены
echo "✓ Проверка 4: Зависимости..."
if [ -d "node_modules" ]; then
    echo "  ✅ node_modules установлены"
else
    echo "  ⚠️  node_modules НЕ установлены"
    echo "     → Запустите: npm install"
fi
echo ""

# Проверка 5: .env файл существует
echo "✓ Проверка 5: .env конфигурация..."
if [ -f ".env" ]; then
    echo "  ✅ .env файл найден"
    if grep -q "AITUNNEL_KEY=" .env; then
        KEY_VALUE=$(grep "AITUNNEL_KEY=" .env | cut -d '=' -f 2)
        if [ ! -z "$KEY_VALUE" ] && [ "$KEY_VALUE" != "your_actual_api_key_here" ]; then
            echo "  ✅ AITUNNEL_KEY установлен"
        else
            echo "  ❌ AITUNNEL_KEY пуст или по-умолчанию!"
            echo "     → Отредактируйте .env и добавьте реальный ключ"
        fi
    else
        echo "  ❌ AITUNNEL_KEY НЕ НАЙДЕН в .env!"
    fi
else
    if [ -f ".env.example" ]; then
        echo "  ⚠️  .env НЕ найден (есть .env.example)"
        echo "     → Скопируйте: cp .env.example .env"
        echo "     → Отредактируйте: AITUNNEL_KEY=ваш_ключ"
    else
        echo "  ❌ Ни .env ни .env.example НЕ найдены!"
    fi
fi
echo ""

# Проверка 6: server.js существует
echo "✓ Проверка 6: server.js..."
if [ -f "server.js" ]; then
    echo "  ✅ server.js найден"
else
    echo "  ❌ server.js НЕ найден!"
    exit 1
fi
echo ""

# Проверка 7: ELLES.html существует
echo "✓ Проверка 7: ELLES.html..."
if [ -f "ELLES.html" ]; then
    echo "  ✅ ELLES.html найден"
    if grep -q "const API_BASE" ELLES.html; then
        echo "  ✅ API_BASE найден в ELLES.html"
    else
        echo "  ❌ API_BASE НЕ найден в ELLES.html!"
        echo "     → Могли не обновить файл"
    fi
else
    echo "  ❌ ELLES.html НЕ найден!"
fi
echo ""

echo "╔════════════════════════════════════════════════════════════╗"
echo "║                  📋 РЕЗУЛЬТАТ ДИАГНОСТИКИ                  ║"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""
echo "Если все проверки пройдены:"
echo "  1. npm install"
echo "  2. npm start"
echo "  3. Откройте ELLES.html в браузере"
echo ""
echo "Если есть ошибки, см. README.md или BACKEND_SETUP.md"
echo ""
