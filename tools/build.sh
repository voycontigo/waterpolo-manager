#!/bin/bash
set -e
cd $(dirname "$0")/../android
KS=/mnt/user-data/outputs/.waterpolo.keystore
[ -f $KS ] || keytool -genkeypair -keystore $KS -storepass android -keypass android -alias waterpolo -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Waterpolo, O=Dev, C=ES" 2>/dev/null
rm -f build/u.apk build/a.apk build/H2OPoloManager.apk
aapt package -f -M AndroidManifest.xml -S res -A assets -I /usr/lib/android-sdk/platforms/android-23/android.jar -F build/u.apk
(cd build && aapt add u.apk classes.dex >/dev/null)
zipalign -f 4 build/u.apk build/a.apk
apksigner sign --ks $KS --ks-pass pass:android --key-pass pass:android --out build/H2OPoloManager.apk build/a.apk 2>/dev/null
apksigner verify build/H2OPoloManager.apk 2>/dev/null && echo SIGNED_OK
ls -l build/H2OPoloManager.apk
