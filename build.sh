#!/bin/bash
# Manual low-RAM APK build for TF Notes (com.tariqfaizi.notes)
# Reuses the JDK, Android SDK and release keystore of ~/workspace/android-calculator.
set -e
cd "$(dirname "$0")"
TOOLS="${TOOLS:-$PWD/../android-calculator}"
export JAVA_HOME=$TOOLS/jdk
export PATH=$JAVA_HOME/bin:$PATH
export ANDROID_HOME=$TOOLS/sdk
BT=$TOOLS/sdk/build-tools/34.0.0
AJAR=$TOOLS/sdk/platforms/android-34/android.jar
KS=$TOOLS/release.keystore
OUT=tf-notes.apk
mkdir -p build
rm -rf build/classes build/dex build/*.apk build/compiled.zip   # never dex stale classes

echo "== 1. aapt2 compile =="
"$BT/aapt2" compile --dir app/res -o build/compiled.zip

echo "== 2. aapt2 link =="
"$BT/aapt2" link -o build/app.unaligned.apk \
  --manifest app/AndroidManifest.xml \
  -I "$AJAR" \
  -A app/assets \
  --auto-add-overlay \
  build/compiled.zip

echo "== 3. javac =="
mkdir -p build/classes
"$JAVA_HOME/bin/javac" -encoding UTF-8 -source 8 -target 8 -Xlint:-options -cp "$AJAR" \
  -d build/classes \
  app/src/android/print/PdfMaker.java \
  app/src/tf/about/AboutLinks.java \
  app/src/com/tariqfaizi/notes/NotesFileProvider.java \
  app/src/com/tariqfaizi/notes/MainActivity.java

echo "== 4. d8 (dex) =="
mkdir -p build/dex
"$BT/d8" --min-api 21 --lib "$AJAR" --output build/dex $(find build/classes -name '*.class')

echo "== 5. add classes.dex to APK =="
cp build/app.unaligned.apk build/app.dex.apk
(cd build/dex && zip -q ../app.dex.apk classes.dex)

echo "== 6. zipalign =="
"$BT/zipalign" -f 4 build/app.dex.apk build/app.aligned.apk

echo "== 7. apksigner sign (same key as the other TF apps) =="
"$BT/apksigner" sign \
  --ks "$KS" --ks-key-alias calculator --ks-pass env:TF_KS_PASS \
  --key-pass env:TF_KS_PASS \
  --out "$OUT" build/app.aligned.apk

echo "== 8. verify =="
"$BT/apksigner" verify -v "$OUT" | head -8
"$BT/aapt2" dump badging "$OUT" | head -14
ls -la "$OUT"; md5sum "$OUT"
echo BUILD DONE
