param([ValidateSet('tv','celular')][string]$Alvo='tv')
$ErrorActionPreference='Stop'
if (Test-Path "$HOME/Documents/Codex/tools/enable-android.ps1") { . "$HOME/Documents/Codex/tools/enable-android.ps1" }
$bt="$env:ANDROID_HOME/build-tools/34.0.0"
$jar="$env:ANDROID_HOME/platforms/android-34/android.jar"
function Confirm-Build {if ($LASTEXITCODE -ne 0){throw "Falha na compilação $LASTEXITCODE"}}
New-Item -ItemType Directory -Force build/classes,build/dex | Out-Null
if (!(Test-Path build/debug.jks)){
keytool -genkeypair -keystore build/debug.jks -storepass android -keypass android -alias androiddebugkey -keyalg RSA -validity 10000 -dname "CN=Android Debug"
Confirm-Build
}
javac -encoding UTF-8 --release 8 -classpath "$jar;lib/zxing.jar" -d build/classes src/MainActivity.java src/Remote.java src/Panel.java src/TouchMap.java
Confirm-Build
jar cf build/classes.jar -C build/classes .
Confirm-Build
& "$bt/d8.bat" --lib $jar --min-api 23 --output build/dex build/classes.jar lib/zxing.jar
Confirm-Build
& "$bt/aapt2.exe" compile --dir res -o build/res.zip
Confirm-Build
$manifest='AndroidManifest.xml'
$apk='TV90.apk'
if($Alvo -eq 'celular'){
 $manifest='build/AndroidManifest.xml'
 $apk='TV-Retro-LDZ-Celular.apk'
 (Get-Content AndroidManifest.xml -Raw).Replace('package="br.ldz.tvretro"','package="br.ldz.tvretro.mobile"').Replace('android:name=".MainActivity"','android:name="br.ldz.tvretro.MainActivity"').Replace('android.hardware.touchscreen" android:required="false"','android.hardware.touchscreen" android:required="true"').Replace('android.software.leanback" android:required="true"','android.software.leanback" android:required="false"').Replace('LEANBACK_LAUNCHER','LAUNCHER').Replace('screenOrientation="landscape"','screenOrientation="sensorLandscape"') | Set-Content $manifest -Encoding UTF8
}
& "$bt/aapt2.exe" link -I $jar --manifest $manifest -A assets --min-sdk-version 23 --target-sdk-version 34 --version-code 9 --version-name 0.6 -o build/base.apk build/res.zip
Confirm-Build
jar uf build/base.apk -C build/dex classes.dex
Confirm-Build
& "$bt/zipalign.exe" -f 4 build/base.apk build/aligned.apk
Confirm-Build
& "$bt/apksigner.bat" sign --ks build/debug.jks --ks-pass pass:android --v4-signing-enabled false --out $apk build/aligned.apk
Confirm-Build
& "$bt/apksigner.bat" verify --verbose $apk
Confirm-Build
& "$bt/aapt.exe" dump badging $apk | Select-String '^package:|launchable-activity'











if ($Alvo -eq 'tv') { Copy-Item -LiteralPath $apk -Destination app-debug.apk -Force }
