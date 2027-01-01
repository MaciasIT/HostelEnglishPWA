# HostelInglés PWA

![CI/CD](https://github.com/MaciasIT/HostelEnglishPWA/actions/workflows/deploy.yml/badge.svg)
[![Version](https://img.shields.io/badge/version-2.6.4-emerald?style=for-the-badge)](https://github.com/MaciasIT/HostelEnglishPWA/releases)

[![React](https://img.shields.io/badge/React-19.0.0-61DAFB?style=for-the-badge&logo=react)](https://reactjs.org/)
[![Vite](https://img.shields.io/badge/Vite-8.0.16-646CFF?style=for-the-badge&logo=vite)](https://vitejs.dev/)
[![Tailwind](https://img.shields.io/badge/Tailwind-4.0.0-38B2AC?style=for-the-badge&logo=tailwind-css)](https://tailwindcss.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![License: AGPL v3](https://img.shields.io/badge/License-AGPL_v3-blue.svg?style=for-the-badge)](https://www.gnu.org/licenses/agpl-3.0)

**HostelInglés** es una aplicación web instalable (PWA) y gratuita para practicar el inglés y el euskera que se usan en hostelería: recepción, sala, bar, pisos y mantenimiento. No requiere registro.

➡️ **[Visita la Demo en Vivo](https://maciasit.github.io/HostelEnglishPWA/)** ⬅️

> [!NOTE]
> Proyecto personal, sin fines comerciales. Todos los departamentos y funciones están abiertos: ya no hay versión Pro ni códigos de invitación.

---

## 🎨 Identidad Visual 2026: «Cyber-Hospitality & Tech»

La aplicación ha sido rediseñada desde sus cimientos bajo una dirección de arte moderna, profesional y de alta gama:
- **Atmósfera:** Base carbón mate profundo (`#090D12`), tarjetas y superficies en `#121820` / `#182230`, y acentos verde esmeralda eléctrico (`#10B981` / `#34D399`) combinados con sutiles toques cian.
- **Home Dinámica:** Nueva portada interactiva que sustituye los assets estáticos por un panel de control con métricas en vivo, accesos rápidos por departamento y selector de modos de estudio.
- **Dashboard:** Racha, progreso diario y frases aprendidas.

---

## 💬 Roleplay y audio

- **Roleplay:** 34 situaciones en 5 departamentos, más un generador que combina situaciones y tipos de cliente. Por defecto el cliente sigue un guion escrito para cada situación, que funciona sin conexión. Antes de empezar se puede elegir un cliente con IA: necesita conexión, tiene un límite de uso y envía el texto de la conversación a un servicio externo. En la conversación se indica quién responde. Los casos de alergias usan siempre el guion.
- **Cortesía:** la app busca en tu respuesta fórmulas de cortesía y vocabulario clave, y propone alternativas.
- **Audio:** usa las voces de tu navegador. El euskera con conexión usa Google Translate; sin conexión, una voz del dispositivo. En los ajustes de voz puedes descargar una voz vasca (93 MB) que funciona en el dispositivo sin enviar las frases.
- **Practicar en voz alta:** en cada frase puedes ver qué palabras entiende el navegador y grabarte para compararte. No hay nota de pronunciación.
- **Dictado por voz:** usa el reconocimiento del navegador y compara el texto con la frase. No puntúa la pronunciación.

### Limitaciones conocidas
- La app aún no muestra la transcripción fonética (IPA) de las frases.
- Las traducciones al euskera están pendientes de revisión por una persona nativa.
- El examen es de tipo test: sirve para practicar y no acredita un nivel oficial. Su diploma tampoco.
- Los códigos de **Equipo** se crean en el móvil de cada persona: no demuestran quién hizo el examen.

### Privacidad
El progreso se guarda en tu dispositivo. Algunas funciones usan servicios externos (reconocimiento de voz del navegador, Google Translate, Google Fonts, Hugging Face y GitHub Pages). El detalle está en la app, en **Ajustes → Privacidad**.

---

## ✨ Funcionalidades y Corpus Lingüístico

- 📊 **Corpus Enriquecido (892 frases):** Vocabulario integral clasificado por áreas operativas: Recepción, Bar/Cafetería, Sala, Cocina/Alérgenos, Pisos y Asistencia Técnica.
- 💬 **103 Diálogos Interactivos:** Escenarios de nivel A2 a B2 que abarcan gestión de quejas graves, protocolos de intoxicación o alergia cruzada, check-in VIP y peticiones complejas.
- 🌐 **Variantes regionales:** 41 equivalencias recopiladas, todavía sin pantalla en la app, entre inglés británico, americano y australiano (*bill/check*, *aubergine/eggplant*, *chips/fries/crisps*).
- 🔁 **Repaso espaciado (FSRS):** cada frase que practicas en flashcards, quiz, dictado, examen o estudio se programa para otro día según cómo te haya salido. El panel muestra los repasos de hoy.
- 🎮 **Gamificación y Modos de Aprendizaje:**
  - **Mi turno:** Ronda de unos cinco minutos con cinco frases de tu puesto, una escucha y una situación con guion. Funciona sin conexión.
  - **Módulo de Frases:** Práctica por bloques o maratón con reproducción secuencial.
  - **Quiz de Mundos:** Sistema progresivo con vidas, rachas y multiplicadores.
  - **Módulo de Dictado:** Escucha y escribe o dicta lo que has oído.
  - **Examen:** Test de 10 preguntas por puesto, con las frases falladas para repasar y un diploma de práctica si apruebas.
  - **Equipo:** El encargado reúne los códigos de los diplomas y ve quién ha aprobado y con qué nota.
- 📱 **Experiencia Mobile-First & PWA:** Frases, flashcards, quiz y diálogos disponibles sin conexión tras la primera visita, con almacenamiento local en IndexedDB y Service Worker configurado con Workbox 7.

---

## 📖 Guía de Uso e Instalación PWA

### Instalación en el Dispositivo (Móvil y Escritorio)
HostelInglés funciona como una aplicación nativa completa mediante tecnología PWA:
- **Android (Chrome):** Pulsa el botón emergente «Instalar App» en la barra de navegación o accede al menú de tres puntos de Chrome y selecciona **«Instalar aplicación»**.
- **iOS (Safari):** Toca el botón **Compartir** de Safari (icono de cuadrado con flecha hacia arriba) y elige **«Añadir a la pantalla de inicio»**.
- **Escritorio (Chrome / Edge / Brave):** Pulsa el icono de instalación en la barra de direcciones superior o instala desde el menú del navegador.

> [!NOTE]
> **Permisos del Navegador:**
> - **Micrófono:** Opcional. Se pide al pulsar el botón del micrófono; también puedes escribir.
> - **Almacenamiento Local (IndexedDB):** Imprescindible para conservar tu progreso, rachas, configuración de idioma y descargar los modelos y datasets offline.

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

# Comprobación de tipos TypeScript
npx tsc -b

# Compilar paquete de producción (Vite + Service Worker PWA)
npm run build

# Previsualizar el bundle compilado localmente
npm run preview
```

---

## 🛠️ Stack Tecnológico

| Área | Tecnología | Versión / Detalle |
|---|---|---|
| **Frontend Core** | React | `19.0.0` (Strict Mode) |
| **Enrutamiento** | React Router | `v8` (`react-router/dom`) |
| **Lenguaje** | TypeScript | `5.4.5` (Strict Type-checking) |
| **Build & Bundler** | Vite | `8.0.16` (Rolldown engine) |
| **Motor de Estilos** | Tailwind CSS | `4.0.0` (Arquitectura `@theme` y Lightning CSS) |
| **Gestión de Estado** | Zustand | `5.0.16` (Sliced Architecture) |
| **Animaciones** | Framer Motion | `12.38.0` |
| **Cliente con IA** | Llama 3.3 70B a través de un proxy propio | Opcional; por defecto responde un guion local |
| **Runtime WASM** | ONNX Runtime Web | `1.22.0-dev`, para la voz vasca en el dispositivo |
| **Audio** | Web Speech API + Google Translate o Piper (euskera) | Voz del dispositivo como alternativa sin conexión |
| **PWA & Offline** | vite-plugin-pwa / Workbox | Service Worker con precaché de 12 MiB para modelos |
| **Persistencia** | IndexedDB (`idb`) | Almacenamiento local de progreso y métricas |
| **Testing** | Vitest + RTL + Playwright | Unitarios, integración y E2E |

---

## 🏗️ Calidad y CI/CD

El proyecto cuenta con un pipeline automatizado de integración y entrega continua en GitHub Actions:
- **Node.js 22 LTS**: Entorno de ejecución estandarizado.
- **Quality Gates**: Auditoría de dependencias (`--audit-level=critical`), verificación estricta de tipos (`tsc -b`), linter de código y ejecución de los tests unitarios.
- **Despliegue Continuo**: Compilación optimizada y publicación instantánea en GitHub Pages.

---

## 📄 Licencia

Este proyecto está distribuido bajo la licencia **GNU Affero General Public License v3.0 (AGPL-3.0)**. Garantiza la libertad de uso, estudio y colaboración abierta para la comunidad.

Contacto: **[michelmacias.it@gmail.com](mailto:michelmacias.it@gmail.com)**.

---

*Desarrollado con dedicación técnica por Michel Macías y el ecosistema de agentes.*
