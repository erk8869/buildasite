# Vendored library: JSZip

- **File:** `vendor/jszip.min.js` (unmodified minified distribution build)
- **Version pin:** JSZip **3.10.1**
- **Source:** https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js
- **Project:** https://github.com/Stuk/jszip
- **SHA-256:** `acc7e41455a80765b5fd9c7ee1b8078a6d160bbbca455aeae854de65c947d59e`
- **Loaded as:** a local classic script (`<script src="vendor/jszip.min.js"></script>`) before the app module. It exposes `window.JSZip`. No CDN or network request is used at runtime.

## License notice

JSZip is dual licensed under the MIT License and GPLv3. The file header states:

> JSZip v3.10.1 - A JavaScript class for generating and reading zip files
> (http://stuartk.com/jszip)
> (c) 2009-2016 Stuart Knightley, David Duponchel, Franz Buchinger, António Afonso
> Dual licenced under the MIT license or GPLv3. See https://raw.github.com/Stuk/jszip/master/LICENSE.markdown

Choose either license for use and redistribution. The unmodified file keeps its original header and license notice.

## Fallback behavior

If `window.JSZip` is missing, `export/zip-export.js` rejects with the exact message:

```
JSZip library missing – ZIP export disabled
```

The app disables only the Download ZIP button. JSON export, import, preview, and autosave stay available.

## Updating

Do not upgrade this pin for V1. If a later version is approved, download the official minified build, verify its hash, update this file, and run the ZIP integrity checks in `docs/TEST_PLAN.md`.
