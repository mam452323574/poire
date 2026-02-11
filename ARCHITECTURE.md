# 🏗️ ARCHITECTURE — Poire.Space Forum

> Document de référence pour la maintenance de l'architecture frontend.
> Dernière mise à jour : 2026-02-09

---

## Vue d'ensemble

Le forum utilise une **architecture hybride SSR + SPA** :

| Mode | Déclencheur | Fichiers impliqués |
|---|---|---|
| **SSR** (Server-Side Rendering) | Rechargement F5, premier accès, SEO bots | `views/forum/topic.ejs` + `views/partials/editor.ejs` |
| **SPA** (Single-Page App) | Navigation interne via clic | `public/js/spa-router.js` → `buildTopicHTML()` + `buildEditorHTML()` |

Les **posts** sont toujours rendus côté client via `topic_view.js` en utilisant le pattern `<template>` + `cloneNode()` (performant et sécurisé contre XSS).

---

## ⚠️ Zones de Duplication

Ce sont les parties du code qui existent en double (EJS côté serveur + JS côté client).
**Toute modification dans l'une DOIT être reportée dans l'autre.**

### 1. Structure du Topic (Header + Layout)

| Élément | SSR (EJS) | SPA (JS) |
|---|---|---|
| Topic Header | `topic.ejs` lignes 34-65 | `spa-router.js` → `buildTopicHTML()` |
| Back Button | `.topic-back-btn` | `.topic-back-btn` |
| Admin Buttons (Pin/Lock) | `.btn-admin .btn-admin-pin .btn-admin-lock` | Idem |
| Post Container | `<div id="posts-container">` | Idem |
| Post Template | `<template id="post-template">` | Idem |
| Loading Sentinel | `<div id="loading-sentinel">` | Idem |

**Classes CSS partagées (définies dans `style.css`)** :
- `.topic-header-row`, `.topic-header-content`, `.topic-admin-actions`
- `.topic-back-btn`, `.btn-admin`, `.btn-admin-pin`, `.btn-admin-lock`
- `.topic-title`, `.topic-scroll-container`, `.topic-container`

### 2. Zone de Réponse (Alert Bars)

| État | SSR (EJS) | SPA (JS) |
|---|---|---|
| Topic verrouillé (non-staff) | `topic.ejs` → `.alert-bar.alert-bar-danger` | `buildTopicHTML()` → idem |
| Topic verrouillé (staff) | `topic.ejs` → `.alert-bar.alert-bar-warning` + éditeur | `buildTopicHTML()` → idem |
| Utilisateur banni | `topic.ejs` → `.alert-bar.alert-bar-danger` + raison | `buildTopicHTML()` → idem |
| Non connecté | `topic.ejs` → `.alert-bar.alert-bar-info` | `buildTopicHTML()` → idem |

### 3. Éditeur Chat Mode

| Élément | SSR (EJS) | SPA (JS) |
|---|---|---|
| Structure complète | `views/partials/editor.ejs` (mode `reply`) | `spa-router.js` → `buildEditorHTML()` |
| Zone d'écriture | `#editor-zone.chat-editor` | Idem |
| Boutons d'action | Stickers, Image, Sondage | Idem |
| Submit | `submitChatForm()` | Idem |
| Formatting Toolbar | `#chat-formatting-toolbar` (B/I/U/Citation/Spoiler) | Idem |
| Sticker Picker | `#sticker-picker` avec tabs (Recherche/Favoris/Récents) | Idem |
| Poll Modal | `#poll-modal` | Idem |
| Image Upload | `#imageInput` avec `multiple` + `EditorManager.handleMultiUpload` | Idem |
| Reply Context | `#reply-context-bar` + `#replyToInput` | Idem |
| Hidden Inputs | `replyTo` (`#replyToInput`) + `poll` (`#pollInput`) | Idem |

### 4. Post Template

Le `<template id="post-template">` est identique dans les deux modes. Il est:
- Défini dans `topic.ejs` (lignes 68-106 environ)
- Dupliqué dans `buildTopicHTML()` de `spa-router.js`
- Consommé par `topic_view.js` → `renderPosts()` via `cloneNode()`

---

## 📜 Contrats de Synchronisation

### Règle 1 : Parité structurelle
Les classes CSS, les IDs, les `aria-*`, et les handlers `onclick` doivent être **identiques** entre EJS et JS.

### Règle 2 : Classes CSS > Styles inline
Utiliser les classes CSS du design system (`style.css`) plutôt que des styles inline.
Cela garantit que les deux modes héritent du même thème et des mêmes responsive breakpoints.

### Règle 3 : Fonctions globales
Les handlers comme `exitMobileTopic()`, `toggleLock()`, `submitChatForm()`, `triggerImageUpload()`, `wrapSelection()` sont définis globalement (via `window.*`) et doivent fonctionner dans les deux modes.

### Règle 4 : Vérifier les deux chemins
Après toute modification de la zone topic/éditeur, **tester les deux scénarios** :
1. **F5** sur un topic → SSR (`topic.ejs`)
2. **Clic** depuis la sidebar → SPA (`buildTopicHTML` + `buildEditorHTML`)

---

## 🏛️ Architecture de Rendu des Posts

```
┌──────────────────┐     ┌────────────────────┐
│   F5 / SSR       │     │   SPA Navigation   │
│   topic.ejs      │     │   spa-router.js    │
│                  │     │   buildTopicHTML()  │
└────────┬─────────┘     └────────┬───────────┘
         │                        │
         │  Les deux produisent:  │
         │  - <div id="posts-container"> (vide)
         │  - <template id="post-template">
         │                        │
         └────────────┬───────────┘
                      │
                      ▼
         ┌────────────────────────┐
         │   topic_view.js        │
         │   renderPosts()        │
         │   template.cloneNode() │
         │   (XSS-safe + rapide) │
         └────────────────────────┘
                      │
                      ▼
         ┌────────────────────────┐
         │   API: /api/topic/:id  │
         │   /posts + /metadata   │
         │   (données JSON)       │
         └────────────────────────┘
```

---

## 📁 Fichiers Clés

| Fichier | Responsabilité |
|---|---|
| `views/forum/topic.ejs` | Template SSR du topic (header + layout + reply area) |
| `views/partials/editor.ejs` | Template SSR de l'éditeur (modes: reply, standard) |
| `public/js/spa-router.js` | Router SPA + `buildTopicHTML()` + `buildEditorHTML()` |
| `public/js/topic_view.js` | Rendu des posts via template cloning + scroll infini |
| `public/js/editor-manager.js` | Logique de l'éditeur (upload, toolbar, stickers) |
| `public/css/style.css` | Design system (toutes les classes CSS) |
| `controllers/apiController.js` | API endpoints pour les données (metadata, posts) |

---

## 🔮 Piste Future : Éliminer la Duplication

**Option A — Endpoint HTML partiel** :
Créer un endpoint `/partials/topic-shell/:id` qui renvoie le HTML via EJS.
Le SPA fetch ce HTML au lieu de le construire → supprime `buildTopicHTML` et `buildEditorHTML`.

**Option B — Pattern HTMX/Turbolinks** :
Chaque navigation SPA fait `fetch('/topic/:id', {headers: {'X-Partial': true}})`.
Le serveur renvoie uniquement le `.main-content` → 0 duplication par design.

⚠️ Ces options impliquent un refactoring significatif et des compromis (cacheabilité, perf serveur).
Le système actuel avec synchronisation manuelle + commentaires `SYNC REQUIRED` est suffisant
pour l'échelle actuelle du projet.
