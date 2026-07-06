#!/bin/bash
# generate_apk.sh
# Exécuter depuis la racine du projet

# Vérifier que le keystore existe
if [ ! -f android/vision-noble.keystore ]; then
  echo "[1/5] Création du keystore..."
  keytool -genkeypair \
    -v \
    -keystore android/vision-noble.keystore \
    -keyalg RSA \
    -keysize 2048 \
    -validity 10000 \
    -alias vision-noble \
    -storepass visionnoble2026 \
    -keypass visionnoble2026 \
    -dname "CN=Vision Noble, OU=App, O=Vision Noble, L=Android, S=None, C=FR"
fi

# Synchroniser les dépendances Capacitor
echo "[2/5] Synchronisation des plugins Capacitor..."
npx cap sync android

# Compiler la version release
echo "[3/5] Construction de l'APK release..."
./gradlew assembleRelease

# Vérifier le résultat
if [ -f android/app/build/outputs/apk/release/app-release.apk ]; then
  echo "[4/5] ✅ APK généré avec succès !"
  echo "📁 Chemin : android/app/build/outputs/apk/release/app-release.apk"
  echo "[5/5] 🎉 Déploiement terminé."
else
  echo "❌ Erreur pendant la compilation."
  exit 1
fi
