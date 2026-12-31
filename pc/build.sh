#!/bin/bash
# Збірка Repeaters-PC.jar: код застосунку + заміна Android (pc/src) + бібліотеки з Maven Central. Запуск із кореня репозиторію: pc/build.sh [тека результату]
set -euo pipefail
OUT=$(realpath -m "${1:-build/pc}"); LIB=$(realpath -m "${LIB:-$OUT/lib}"); rm -rf "$OUT/c"; mkdir -p "$OUT/c" "$LIB"
while read -r u h; do [ -n "$u" ] || continue; f="$LIB/$(basename "$u")"; [ -f "$f" ] || curl -fsSL --retry 5 --retry-delay 5 --retry-all-errors -o "$f" "https://repo1.maven.org/maven2/$u"; echo "$h  $f" | sha256sum -c --quiet; done < pc/libs.txt
find pc/src src/main/java/ua -name '*.java' ! -path 'src/main/java/ua/ham/repeaters/RepeaterWidget.java' ! -path 'src/main/java/ua/ham/repeaters/ShareProvider.java' ! -path 'src/main/java/ua/ham/repeaters/Sig.java' > "$OUT/src.txt"
javac -nowarn --release 17 -encoding UTF-8 -cp "$(ls "$LIB"/*.jar | tr '\n' ':')" -d "$OUT/c" @"$OUT/src.txt"
for j in "$LIB"/*.jar; do (cd "$OUT/c" && jar xf "$j"); done
# лишаємо бібліотеки тільки для Windows і Linux x86-64
(cd "$OUT/c" && rm -rf Android FreeBSD OSX OpenBSD Solaris && find Linux Windows -mindepth 1 -maxdepth 1 ! -name x86_64 -exec rm -rf {} +)
rm -rf "$OUT/c/META-INF" "$OUT/c/module-info.class"; mkdir -p "$OUT/c/assets"; cp -r src/main/assets/. "$OUT/c/assets/"; cp pc/res/* "$OUT/c/"
grep -oP "versionName '\K[^']+" build.gradle | tr -d '\n' > "$OUT/c/version.txt"
printf 'Main-Class: ua.ham.repeaters.pc.Boot\n' > "$OUT/m.txt"; rm -f "$OUT/Repeaters-PC.jar"; jar cfm "$OUT/Repeaters-PC.jar" "$OUT/m.txt" -C "$OUT/c" .
[ -f keystore/app.keystore ] && jarsigner -keystore keystore/app.keystore -storepass android -keypass android "$OUT/Repeaters-PC.jar" androiddebugkey > /dev/null
ls -la "$OUT/Repeaters-PC.jar"
