# HostelEnglish PWA

![CI/CD](https://github.com/MaciasIT/HostelEnglishPWA/actions/workflows/deploy.yml/badge.svg)
[![Version](https://img.shields.io/badge/version-2.7.0-emerald?style=for-the-badge)](CHANGELOG.md)

[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react)](https://reactjs.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite)](https://vitejs.dev/)
[![Tailwind](https://img.shields.io/badge/Tailwind-4-38B2AC?style=for-the-badge&logo=tailwind-css)](https://tailwindcss.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![License: AGPL v3](https://img.shields.io/badge/License-AGPL_v3-blue.svg?style=for-the-badge)](https://www.gnu.org/licenses/agpl-3.0)

**HostelEnglish** es una aplicación web instalable (PWA) y gratuita para practicar el inglés y el euskera que se usan en hostelería: recepción, sala, bar, pisos y mantenimiento. No requiere registro.

➡️ **[Visita la Demo en Vivo](https://maciasit.github.io/HostelEnglishPWA/)** ⬅️

> [!NOTE]
> Proyecto personal, sin fines comerciales. Todos los departamentos y funciones están abiertos: ya no hay versión Pro ni códigos de invitación.

---

## ⏱️ Mi turno: por dónde empezar

El botón principal de la portada. Una ronda de unos cinco minutos con lo de tu puesto:

1. **Cinco frases:** ves el español, intentas decirla, la destapas y dices si te la sabías. Primero salen las que toca repasar hoy.
2. **Una escucha:** oyes una de esas frases y la escribes o la dictas.
3. **Una situación:** en inglés, una conversación corta con el cliente del guion; en euskera, un diálogo en el que destapas tu respuesta.

Al acabar dice cuándo vuelve cada frase. Se puede dejar a medias y seguir ese mismo día. No usa la IA y funciona sin conexión.

---

## 💬 Roleplay y audio

- **Roleplay:** 34 situaciones en 5 departamentos, más un generador que combina situaciones y tipos de cliente. Por defecto el cliente sigue un guion escrito para cada situación, que funciona sin conexión. Antes de empezar se puede elegir un cliente con IA: necesita conexión, tiene un límite de uso y envía el texto de la conversación a un servicio externo. En la conversación se indica quién responde. Los casos de alergias usan siempre el guion.
- **Cortesía:** la app busca en tu respuesta fórmulas de cortesía y vocabulario clave, y propone alternativas.
- **Audio:** usa las voces de tu navegador. El euskera con conexión usa Google Translate; sin conexión, una voz del dispositivo. En los ajustes de voz puedes descargar una voz vasca (93 MB) que funciona en el dispositivo sin enviar las frases.
- **Practicar en voz alta:** en cada frase puedes ver qué palabras entiende el navegador y grabarte para compararte. No hay nota de pronunciación.
- **Dictado por voz:** usa el reconocimiento del navegador y compara el texto con la frase. No puntúa la pronunciación.

### Limitaciones conocidas
- El Roleplay solo existe en inglés.
- La app aún no muestra la transcripción fonética (IPA) de las frases.
- Las traducciones al euskera están pendientes de revisión por una persona nativa.
- El examen es de tipo test: sirve para practicar y no acredita un nivel oficial. Su diploma tampoco.
- Los códigos de **Equipo** se crean en el móvil de cada persona: no demuestran quién hizo el examen.

### Privacidad
El progreso se guarda en tu dispositivo. Algunas funciones usan servicios externos (reconocimiento de voz del navegador, Google Translate, Google Fonts, Hugging Face y GitHub Pages). Si eliges el cliente con IA en Roleplay, el texto de la conversación pasa por Cloudflare y llega a Nous Research. El detalle está en la app, en **Ajustes → Privacidad**.

---

## ✨ Funcionalidades y Corpus Lingüístico

- 📊 **Corpus Enriquecido (892 frases):** Vocabulario integral clasificado por áreas operativas: Recepción, Bar/Cafetería, Sala, Cocina/Alérgenos, Pisos y Asistencia Técnica.
- 💬 **103 Diálogos Interactivos:** Escenarios de nivel A2 a B2 que abarcan gestión de quejas graves, protocolos de intoxicación o alergia cruzada, check-in VIP y peticiones complejas.
- 🌐 **Variantes regionales:** 41 equivalencias recopiladas, todavía sin pantalla en la app, entre inglés británico, americano y australiano (*bill/check*, *aubergine/eggplant*, *chips/fries/crisps*).
- 🔁 **Repaso espaciado (FSRS):** cada frase que practicas en Mi turno, flashcards, quiz, dictado, examen o estudio se programa para otro día según cómo te haya salido. El panel muestra los repasos de hoy.
- 🎮 **Gamificación y Modos de Aprendizaje:**
  - **Módulo de Frases:** Práctica por bloques o maratón con reproducción secuencial.
  - **Flashcards:** Tarjetas con «Otra vez, Difícil, Bien, Fácil», que deciden cuándo vuelve cada frase.
  - **Quiz:** Tres modos, con vidas y racha de aciertos.
  - **Rush Hour:** Cinco comandas en dos minutos, con ruido de sala.
  - **Módulo de Dictado:** Escucha y escribe o dicta lo que has oído.
  - **Examen:** Test de 10 preguntas por puesto, con las frases falladas para repasar y un diploma de práctica si apruebas.
  - **Equipo:** El encargado reúne los códigos de los diplomas y ve quién ha aprobado y con qué nota.
- 📱 **Experiencia Mobile-First & PWA:** Mi turno, frases, flashcards, quiz, diálogos, examen y Roleplay con guion disponibles sin conexión tras la primera visita, con almacenamiento local en IndexedDB y Service Worker configurado con Workbox 7.

---

## 📖 Guía de Uso e Instalación PWA

### Instalación en el Dispositivo (Móvil y Escritorio)
HostelEnglish funciona como una aplicación nativa completa mediante tecnología PWA:
- **Android (Chrome):** Pulsa el botón emergente «Instalar App» en la barra de navegación o accede al menú de tres puntos de Chrome y selecciona **«Instalar aplicación»**.
- **iOS (Safari):** Toca el botón **Compartir** de Safari (icono de cuadrado con flecha hacia arriba) y elige **«Añadir a la pantalla de inicio»**.
- **Escritorio (Chrome / Edge / Brave):** Pulsa el icono de instalación en la barra de direcciones superior o instala desde el menú del navegador.

> [!NOTE]
> **Permisos del Navegador:**
> - **Micrófono:** Opcional. Se pide al pulsar el botón del micrófono; también puedes escribir.
> - **Almacenamiento Local (IndexedDB):** Imprescindible para conservar tu progreso, rachas, configuración de idioma y datos para usar la app sin conexión.

### Cómo hacer un roleplay
1. Entra en **Roleplay** y elige el acento del cliente.
2. Escoge una situación o pulsa **«Generar Situación Inesperada»**.
3. Responde en inglés, hablando o escribiendo.
4. Revisa las sugerencias de cortesía y vocabulario.

---

## 💻 Guía de Desarrollo Local

### Requisitos Previos
- **Node.js**: v22 LTS o superior (`node -v`).
- **npm**: v10 o superior (`npm -v`).

### Puesta en Marcha

```bash
# 1. Clonar el repositorio
git clone https://github.com/MaciasIT/HostelEnglishPWA.git
cd HostelEnglishPWA

# 2. Instalar dependencias (con flag legacy-peer-deps por compatibilidad React 19)
npm install --legacy-peer-deps

# 3. Iniciar servidor de desarrollo local
npm run dev
```

El servidor local arrancará por defecto en `http://localhost:5173/HostelEnglishPWA/`.

### Verificación de Calidad y Tests

```bash
# Ejecutar suite de pruebas unitarias e integración (Vitest)
npm run test:run

# Comprobación de tipos TypeScript y lint
npx tsc -b
npm run lint

# Pruebas de navegador (la primera vez: npx playwright install chromium)
npm run test:e2e

# Compilar paquete de producción (Vite + Service Worker PWA)
npm run build

# Previsualizar el bundle compilado localmente
npm run preview
```

---

## 🛠️ Stack Tecnológico

| Área | Tecnología | Versión / Detalle |
|---|---|---|
| **Frontend Core** | React | 19 (Strict Mode) |
| **Enrutamiento** | React Router | 8 (`HashRouter`) |
| **Lenguaje** | TypeScript | 5.9, en modo estricto |
| **Build & Bundler** | Vite | 8 |
| **Motor de Estilos** | Tailwind CSS | 4 (arquitectura `@theme`) |
| **Gestión de Estado** | Zustand | 5, por slices |
| **Animaciones** | Framer Motion | 12 |
| **Cliente con IA** | Llama 3.3 70B a través de un proxy propio | Opcional; por defecto responde un guion local |
| **Runtime WASM** | ONNX Runtime Web | `1.22.0-dev`, para la voz vasca en el dispositivo |
| **Audio** | Web Speech API + Google Translate o Piper (euskera) | Voz del dispositivo como alternativa sin conexión |
| **PWA & Offline** | vite-plugin-pwa / Workbox | Service Worker; la primera descarga para usarla sin conexión son unos 2,5 MB |
| **Persistencia** | IndexedDB (`idb`) | Almacenamiento local del progreso |
| **Testing** | Vitest + RTL + Playwright | Unitarios, integración y pruebas de navegador |

---

## 🏗️ Calidad y CI/CD

El proyecto cuenta con un pipeline automatizado de integración y entrega continua en GitHub Actions:
- **Node.js 22 LTS**: Entorno de ejecución estandarizado.
- **Quality Gates**: Auditoría de dependencias (`--audit-level=critical`), verificación estricta de tipos (`tsc -b`), linter de código y tests unitarios y de integración.
- **Browser tests**: pruebas de navegador con tamaño de móvil contra la versión compilada, en cada PR.
- **Despliegue Continuo**: Compilación optimizada y publicación en GitHub Pages al fusionar en `main`.

---

## 📄 Licencia

Este proyecto está distribuido bajo la licencia **GNU Affero General Public License v3.0 (AGPL-3.0)**. Garantiza la libertad de uso, estudio y colaboración abierta para la comunidad.

Contacto: **[michelmacias.it@gmail.com](mailto:michelmacias.it@gmail.com)**.

---

*Desarrollado con dedicación técnica por Michel Macías y el ecosistema de agentes.*
