# Kashmir Decor for iPhone

Native Flutter rebuild. Run from the website checkout on a development branch. Flutter 3.38.7, Dart 3.10.7 and Python with Pillow are used by the verification workflow.

```sh
cd apps/kashmir_ios
python3 tool/prepare.py
flutter pub get
flutter gen-l10n
flutter analyze
flutter test
```

On a Mac use `flutter build ios --simulator` or `flutter build ios --release --no-codesign`. For a physical device select the owner’s team in Runner.xcworkspace, confirm availability of uz.kashmirdecor.app, enable Developer Mode and run Flutter against the paired device. The CI source artifact includes the generated Runner, lockfile and fonts. Set API_BASE_URL to an HTTPS staging origin with the mobile API available. Production requires review and deployment of the backend commit separately.
