# Changelog

Todos los cambios notables en este proyecto serán documentados en este archivo.

El formato está basado en [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
y este proyecto adhiere a [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.7.0] - 2027-01-01
### Añadido
- **Mi turno:** ronda de unos cinco minutos con cinco frases de tu puesto, una escucha y una situación. Se puede dejar a medias y funciona sin conexión.
- **Repaso espaciado (FSRS)** conectado a las flashcards, el quiz, el dictado, el examen y el estudio, con los repasos de hoy en el panel.
- **Practicar en voz alta:** ver qué palabras entiende el navegador y grabarse para compararse, sin nota de pronunciación.
- **Voz vasca descargable** (93 MB), que lee las frases en el dispositivo sin enviarlas.
- **Cliente con IA opcional** en Roleplay, con aviso y límite de uso, y un guion propio para cada situación.
- **Diploma de práctica** al aprobar el examen por puesto: descargar, imprimir o copiar el código para Equipo.
- Página de Privacidad y página «No encontrada».
- Pruebas de navegador en cada PR.

### Cambiado
- Todo está abierto: se retiran la versión Pro y los códigos de invitación.
- La portada, el examen, el diploma y Equipo dicen solo lo que la app mide. Equipo muestra quién ha aprobado y con qué nota.
- Las respuestas falsas del examen son del mismo tema y de longitud parecida.
- Los permisos se piden al usar cada función, no al arrancar.
- Icono nuevo, sin el nombre antiguo, a su tamaño real y con margen para Android.
- Librerías actualizadas dentro de su misma versión mayor.

### Corregido
- El euskera por internet no sonaba: Google rechazaba la petición.
- La voz vasca se guardaba dos veces (63 MB de más) y «Borrar la voz» no quitaba la copia.
- Entre las 0:00 y las 2:00, la práctica se apuntaba al día anterior.
- Errores de fonética, signos y traducciones en las frases.
- El foco del teclado se perdía al elegir puesto.
- Las páginas se abrían a media altura al venir de otra.
- El examen por puesto aprobaba con el 70 %, pero la pantalla de resultados exigía el 80 %.

### Eliminado
- Código que no usaba nadie: reconocimiento de voz Whisper, motor de IA local (WebLLM), credenciales de «competencia oral» y pantallas antiguas.

### Seguridad
- Corregidas las vulnerabilidades conocidas de las dependencias.
- Los tests legales comprueban ahora la app real.

## [2.6.4] - sin fecha de publicación (pendiente de decisión de Michel)
### Changed
- Cifras de documentación verificadas con comandos: 892 frases, 103 diálogos, 2180 tests unitarios (vitest run, 320 ficheros). Los badges de README se han corregido.
- Insignia "WCAG AAA (7:1)" retirada del README: no está verificada (ver informe de auditoría).
### Notes
- **Corrección (2027-01-01):** la cifra de 2180 tests de esta entrada era errónea. Eran 745 al revisarla el 2026-12-31.
- Versión en package.json y package-lock.json: 2.6.4. Esta entrada documenta la versión que ya figura en esos ficheros.

## [2.6.3] - 2026-11-02
### Added
- **Edge LLM Proxy**: Integration with Cloudflare Workers proxy (`puestoya-plano-ia`) forwarding to Nous Research API (`meta-llama/llama-3.3-70b-instruct`) with streaming SSE.
- **Instant Roleplay Start**: Bypasses the 880MB WebLLM download on mobile/desktop when edge proxy is active, providing instantaneous start with fallback to procedural offline responder.
### Fixed
- **Voice Test Language**: Audio test in Settings now adapts text and voice filtering to the active target language (English/Basque), eliminating cross-language TTS distortions.

## [2.5.1] - 2026-07-27
### Added
- Deploy hardening for GitHub Pages: `public/_headers`, `robots.txt`, `sitemap.xml`, and `404.html` fallback to improve public exposure control and offline behavior.
- OpenSpec change `openspec/changes/cve-react-router-v8` documenting the react-router v8 CVE and the explicit decision not to migrate while the app stays on React 18.
### Changed
- Package and release metadata aligned to version `2.5.1`.
### Fixed
- CI quality gates hardened around TypeScript, lint, tests, and build validation.
- Security header baseline documented for Pages deployment.

## [2.5.0] - 2026-07-20
### Added
- **Dataset Expansion**: Expanded phrase and dialogue datasets to cover more intermediate vocabulary.
- **UX Polish**: Install button visibility behavior refined to hide while scrolling down and reappear on scroll up.
### Changed
- **Dependencies**: Major dependency updates including Vite 8, @vitejs/plugin-react 6, React Router 6.30, Vitest 4, and PostCSS 8.5.20.
- **Stability**: Multiple maintenance updates from Dependabot.
### Fixed
- **Dictation Test CI**: Fixed `speechSynthesis.getVoices` mocking so the Dictation module works reliably in CI.
- **License Cleanup**: Clarified AGPL + Commercial dual-license model and cleaned licensing docs.
- **Design Validation**: Completed PWA design validation pass and cleaned leftover assets/config.

## [2.4.0] - 2026-04-09
### Added
- **Accessibility**: Full A11y coverage with `aria-live`, labels, roles, and screen-reader-friendly data tables.
- **Modular Architecture**: Migration to a feature-based architecture for Dictation, Flashcards, Dialogues, and Phrases.
### Changed
- **Type Safety**: Enabled TypeScript Strict Mode across the project.
- **State Management**: Zustand slices modularized into `data`, `prefs`, `progress`, and `ui`.
### Fixed
- **Audio Sync Loop**: Fixed an infinite loop in `useDictationLogic` with ref-based guards.
- **Test Stability**: Updated selector strategy in tests to use accessible roles and labels.
- **Navigation**: Fixed carousel index overflow behavior in Flashcards and Phrases.

## [2.3.0] - 2026-04-09
### Added
- New feature-based architecture under `features/`.
- Modularized **Examen** module with dedicated presentation and logic hooks.
- Technical audit and refactor roadmap document (`AUDITORIA_360_HostelEnglishPWA.md`).
### Changed
- Enabled TypeScript Strict Mode.
- Centralized logic through `useExamLogic` to reduce duplication.
### Fixed
- **Security**: Fixed critical RCE/DoS issues via forced `serialize-javascript@7.0.5`.
- **XSS Risk**: Removed `dangerouslySetInnerHTML` usage in exposed components.
- **CI/CD**: Added mandatory `npm test` gate before deployment.
- **50+ Typing Issues**: Resolved strict-mode type errors after enabling strict TypeScript checks.
- **Euskera Phonetics**: Corrected sibilant combination handling in phonetic engine.

## [2.2.0] - Prior release
- Initial stable release with multi-language support (ES, EN, EU).
- Local persistence via IndexedDB.
- Core features: Quiz, Phrases, and Conversations.
