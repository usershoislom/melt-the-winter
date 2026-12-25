# «Растопи зиму» / Melt the Winter: веб-версия и приложения

Играть: https://usershoislom.github.io/melt-the-winter/

- `game/`: исходники игры, описание в `game/README.md`.
- `art/`: скрипты, которые делают фигуры в Blender и нарезают звуки.
- `test/`: проверка заданий.
- `shell/`: общая прослойка. `shell.js` добавляет то, чего не хватает внутри приложений: вторую копию прогресса, возврат звука после звонка, отступы у выреза камеры, кнопку «Назад». В `shell/dev/` лежат проверки и рисование значков.
- `android/`: приложение для Android. Без разрешения на интернет.
- `ios/`: приложение для iPhone и iPad. Собирается на Mac от GitHub (`.github/workflows/ios.yml`) после каждой отправки в `main`, снимки из симулятора попадают в ветку `ios-screenshots`.
- `web/`, `android/app/src/main/assets/game/`, `ios/Melt/game/` создаёт `build.py`, поэтому в репозитории их нет.

## Новый компьютер (Windows)

Нужны Git for Windows, Python 3 и вход в GitHub (окно появится при первом `git push`).

1. `git clone https://github.com/usershoislom/melt-the-winter.git`
2. `python build.py`
3. Из Git Bash: `./setup_tools.sh`, а с виртуальным телефоном `./setup_tools.sh --emulator`. Всё ложится в `tools/`.
4. Перенести вручную `android/melt.jks` и `android/keystore.properties` со старого компьютера, см. ниже. Без них собирается только пробная версия.
5. Автор коммитов в открытом репозитории: `git config user.name usershoislom` и `git config user.email 125740254+usershoislom@users.noreply.github.com`, чтобы не раскрывать настоящую почту.

## Новая версия игры

1. Изменить файлы в `game/` и проверить задания: `node test/tasks.mjs`.
2. `python build.py` раскладывает игру по веб-версии и обоим приложениям. Если файла не хватает или игра обращается к чужому сайту, сборка остановится и скажет об этом.
3. `python shell/dev/check_web.py` проверяет запуск, сохранение и работу без интернета (нужен Microsoft Edge).
4. Закоммитить и отправить в `main`, затем `./publish_web.sh` публикует веб-версию (ветка `gh-pages`).
5. Android, из Git Bash: увеличить `versionCode` и `versionName` в `android/app/build.gradle`, затем `source android/env.sh && cd android && ./gradlew assembleRelease`. APK появится в `android/app/build/outputs/apk/release/`.
6. Проверка на виртуальном телефоне: `source android/env.sh`, запустить `emulator.exe -avd melt`, поставить `app-debug.apk` через `adb install -r`, затем `python shell/dev/android_check.py`.

## Важно

- Прогресс игроков привязан к адресам: сайт выше, `https://appassets.androidplatform.net` на Android и `melt://game` на iOS. Эти адреса и имя приложения `com.meltwinter.game` менять нельзя.
- `android/melt.jks` и `android/keystore.properties` подписывают приложение для Android. Без них нельзя выпустить обновление, которое ставится поверх старого. Репозиторий открытый, поэтому они в него не попадают (`.gitignore`), и отправлять их туда нельзя.
- Отпечаток ключа (SHA-256), чтобы сверить после переноса: `a5df4a49b9c79c53bb7f0603f12f462a0a2f6c693ca5850ab690be29d51975fe`.
- `source android/env.sh` нужен перед любой командой Android: он направляет Java, SDK и временную папку внутрь `tools/`. В обычной временной папке Windows локальные соединения Java могут не работать.
- Установка на настоящий iPhone или iPad требует платной подписки Apple Developer Program.

## Состояние на 25 декабря 2026

- Веб-версия опубликована. Текущая версия сайта 1.4. Приложения пока остаются на 1.2.1 (`versionCode` 5): Android и iPhone собираем только по просьбе владельца, точно как веб-версию.
- Приложение для iPhone и iPad собирается и открывается в симуляторе. Картинка там темнее, пока в игре включены тени: вся сцена считается затенённой. На iPad игра через полминуты сама выключила тени из-за медленной работы, и картинка стала светлой. Вероятная причина в самом симуляторе: он не умеет сравнивать глубину так, как это делают тени в three.js. На настоящем iPhone это не проверено. Проверка: открыть сайт игры в Safari на iPhone. Если снег серый, а не почти белый, тени нужно чинить в коде игры.
