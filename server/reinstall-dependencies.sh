#!/bin/bash

echo "🧹 Limpiando archivos antiguos..."

# Eliminar package-lock.json con referencias al registro privado
rm -f package-lock.json

# Eliminar node_modules
echo "🗑️ Eliminando node_modules..."
rm -rf node_modules

# Limpiar caché de npm
echo "🧼 Limpiando caché de npm..."
npm cache clean --force

# Verificar que usa el registro correcto
echo "✅ Verificando registro npm..."
REGISTRY=$(npm config get registry)
echo "   Registro actual: $REGISTRY"

# Reinstalar todas las dependencias
echo "📦 Instalando dependencias desde registro público..."
npm install

echo ""
echo "✅ ¡Instalación completada!"
echo ""
echo "Dependencias instaladas:"
npm list --depth=0


