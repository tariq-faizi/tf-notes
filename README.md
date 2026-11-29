# TF Notes

Offline Pashto-first notepad for Android with rich text, checklists and export.

## Features

- Notes save automatically. There is no Save button.
- Rich text, checklists, folders and tags.
- Right-to-left Pashto interface with an English switch.
- Export a note as text, `.txt`, A4 PDF or picture.
- Works fully offline and asks for no permissions.

## Tech

Java shell + WebView (HTML, CSS, JavaScript), Android SDK 34, min SDK 21. Headless browser tests.

Package `com.tariqfaizi.notes` · version 1.0

## Layout

```
app/src/                 Java shell (storage, PDF, sharing)
app/assets/              the app: index.html, js/, css/, about/
test/                    headless tests
licenses/                font licences
build.sh                 manual build pipeline
```

## Note on this repository

This repository holds the source code. Binary assets (fonts, launcher icons, bundled native libraries) and the signing key are not included, so the project will not build as-is. The build script shows the full pipeline: `aapt2` → `javac` → `d8` → `zipalign` → `apksigner`, without Gradle.

The app is not on Google Play. An APK is available on request.

## Author

**Tariq Faizi** — BSc Computer Science, Paktia University. Android apps, web, and database development.

- GitHub: [tariq-faizi](https://github.com/tariq-faizi)
- LinkedIn: [tariq-faizi-af](https://www.linkedin.com/in/tariq-faizi-af/)
- Email: tariqfaizizazai@gmail.com
