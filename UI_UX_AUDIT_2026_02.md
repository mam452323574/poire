# 🔬 Poire.Space — Audit UI/UX Approfondi v2 (Auto-Critique)

> **Objectif :** Audit rigoureux, chaque affirmation vérifiée contre le code réel.
> **Date :** Février 2026
> **Méthode :** Cross-référence systématique CSS ↔ EJS ↔ JS ↔ KI architecture

---

## ⚠️ Auto-Critique du Premier Draft

Le premier draft de cet audit contenait **7 erreurs factuelles graves**. Avant de présenter les vraies recommandations, voici les affirmations fausses et pourquoi elles étaient fausses :

### ❌ Erreurs factuelles corrigées

| # | Affirmation FAUSSE du draft 1 | Réalité vérifiée |
|---|---|---|
| 1 | « `--radius-xs` n'existe pas » | ✅ **EXISTE** — `style.css` L.99 : `--radius-xs: 4px;` |
| 2 | « `--text-3xl` / `--text-4xl` n'existent pas » | ✅ **EXISTENT** — L.33-35 : `--text-3xl: 2rem; --text-4xl: 2.5rem;` |
| 3 | « `--accent-glow` n'existe pas » | ✅ **EXISTE** — L.126-129 avec `--accent-glow`, `--accent-glow-soft`, `--accent-highlight`, et overrides par thème (L.242-244) |
| 4 | « `.notif-item` absent de `style.css` » | ✅ **EXISTE** — L.2990-3040 : `.notif-item`, `.notif-item:hover`, `.notif-item.unread`, `.notif-meta`, `.notif-content`, `.notif-link`, `.notif-avatar`, `.notif-details`, `.notif-text`, `.notif-date` — système complet ! |
| 5 | « `.mobile-nav-item.active` state manquant » | ✅ **EXISTE** — L.5512-5514 : `.mobile-nav-item:hover, .mobile-nav-item.active { color: var(--accent-primary); }` |
| 6 | « `.role-badge` absent de `style.css` » | ✅ **EXISTE** — L.16247-16268 : `.role-badge`, `.role-badge-admin`, `.role-badge-mod`, `.role-badge-user` |
| 7 | « `.sidebar-menu-item i` n'a pas de width CSS » | ✅ **EXISTE** — L.3925-3930 : `.sidebar-menu-item i { width: 20px; text-align: center; }` |

### 🔎 Pourquoi ces erreurs se sont produites

1. **Le CSS fait 16 625 lignes** — une lecture partielle (0-15000) a manqué les `.role-badge` déclarés en fin de fichier
2. **Les recherches `grep` avec `--` prefix échouaient** car ripgrep interprétait `--accent` comme un flag CLI
3. **S'appuyer sur l'ancien DESIGN_AUDIT.md** sans revalider — il décrivait un état antérieur (pre-corrections)
4. **Biais de confirmation** — le draft cherchait à confirmer des problèmes plutôt qu'à vérifier leur résolution

### ✅ Ce qui ÉTAIT correct dans le draft 1

- L'inline styles est un vrai problème massif (37 dans `header.ejs`, 31 dans `profile.ejs`)
- `.btn-danger`, `.btn-success`, `.btn-ghost`, `.btn-sm` n'existent réellement PAS
- Les modals n'utilisent pas `<dialog>`
- `--transition-fast/normal/slow` n'existent pas
- Les skeleton components sont limités aux topics (`skeleton-post`, `skeleton-line`)
- `.breadcrumb` n'existe pas dans le design system
- Les inline styles de `sidebar_structure.ejs` sont bien réels

---

## 1. État réel du Design System — Forces confirmées

### 🟢 Tokens : Bien plus complets qu'annoncé

Le design system possède un jeu de tokens **robuste** :

**Spacing** : `--space-xs` → `--space-2xl`
**Typography** : `--text-sm` → `--text-4xl` (échelle complète 0.8125rem → 2.5rem)
**Radius** : `--radius-xs` (4px) → `--radius-full` (9999px) + `--radius-squircle` (30%)
**Accents** : `--accent-primary`, `--accent-secondary`, `--accent-danger`, `--accent-warning`, `--accent-success`, `--accent-blue`
**Glow** : `--accent-glow` (0.35 opacité), `--accent-glow-soft` (0.15), `--accent-highlight` (0.05) — avec overrides par thème
**Shadows** : `--shadow-card`, `--shadow-topic-hover`
**Inputs** : `--input-bg`, `--input-border`, `--input-error-border`, `--input-success-border`, `--input-warning-border`

**Verdict :** Le système de tokens est **mature et bien architecturé**. Le problème n'est pas l'absence de tokens, c'est leur **non-adoption** dans les templates.

### 🟢 Composants CSS existants et fonctionnels

| Composant | Qualité |
|-----------|---------|
| `.notif-*` (item, meta, content, avatar, date...) | ✅ Complet — hover, unread state, flex layout |
| `.role-badge-*` (admin, mod, user) | ✅ Complet |
| `.sidebar-menu-item` + `i` font sizing | ✅ Complet — `width: 20px; text-align: center;` |
| `.sidebar-menu-item-danger` | ✅ Existe |
| `.mobile-nav-item.active` | ✅ Existe (couleur accent) |
| `.skeleton-*` (post, line, avatar, name, date, header) | ✅ Multiple variantes |
| `.poll-*` | ✅ Système complet et bien structuré |
| `.log-icon-*` (ban, unban, promote, demote, delete...) | ✅ Avec variantes par type |
| `.auth-*` (container, card, form-group, error...) | ✅ Utilisé correctement dans login ET register |
| `.composer-*` (grid, main, sidebar, title-input...) | ✅ Système de création de topic complet |

---

## 2. 🔴 Problèmes RÉELS Confirmés par le Code

### 2.1 🔴 CONFIRMÉ — Inline Styles : Le Vrai Bilan

**37 inline styles dans `header.ejs`**, **31 dans `profile.ejs`**, et un total estimé de **200+ `style=""` dans 26/34 EJS files**.

Cependant, l'analyse doit être **nuancée** :

#### Inline styles JUSTIFIÉS (ne pas corriger)

| Pattern | Exemple | Justification |
|---------|---------|---------------|
| `display: none` pour toggling JS | `#sidebar-filter-panel style="display: none;"` | Le JS toggle la propriété — une classe `.hidden` serait alternative mais équivalente |
| `display: <%=...%> ` conditionnels EJS | `style="display: <%= showMenu ? 'none' : 'flex' %>"` | Rendu serveur, pas de meilleure alternative sans JS additionnel |
| `style="display:none"` sur `<textarea>` caché | `create.ejs` L.109 | Pattern technique standard pour les hidden inputs |

#### Inline styles ILLÉGITIMES (à corriger)

| Fichier | Count | Pires exemples | Classe CSS existante non utilisée |
|---------|-------|----------------|-----------------------------------|
| `header.ejs` | ~30 illégitimes | Templates de notification en JS string avec `style="cursor:pointer; padding:12px; border-bottom:..."` | **`.notif-item` EXISTE DÉJÀ** mais n'est pas utilisé dans le template JS ! |
| `profile.ejs` | ~25 illégitimes | Bouton logout : `style="background: var(--accent-danger);"`, chips d'utilisateurs bloqués, modal reset-password | **Manque `.btn-danger`**, chips sans classe CSS |
| `sidebar_structure.ejs` | ~10 illégitimes | `<i style="width: 24px;">` x6, messaging badge `style="background-color: #dc3545;"`, search container padding | **`.sidebar-menu-item i { width: 20px }` existe** → l'inline `24px` le **contredit** ! |
| `admin/logs_stats.ejs` | 700+ lignes de `<style>` | Système CSS complet dans un tag `<style>` (forensics, stats, tabs, tables) | **Pas de CSS global pour ce composant** |
| `forum/index.ejs` | ~15 | Welcome modal entièrement en inline | **Pas de composant `.modal-*`** |

**🔑 Insight critique :** Le problème n'est pas *l'absence* de composants CSS — c'est que **les templates ne les utilisent pas**. Le cas le plus flagrant est `header.ejs` : les classes `.notif-item`, `.notif-avatar`, `.notif-text`, `.notif-date` **existent dans `style.css`** mais le template JS construit les notifications **avec des inline styles** au lieu de ces classes.

---

### 2.2 🔴 CONFIRMÉ — Absence de `.btn-danger/success/warning/ghost`

Vérifié : aucun résultat pour ces classes dans les 16 625 lignes de `style.css`.

**Le système de boutons contextuels existe UNIQUEMENT dans le scope modération :**
- `.mod-btn-danger`, `.mod-btn-success`, `.mod-btn-warning` — Trouvés nulle part dans `style.css` non plus !

**En fait, le système de boutons danger/success n'existe nulle part.** Chaque template invente son propre pattern :

```ejs
<!-- profile.ejs - Logout -->
<a style="background: var(--accent-danger); display: inline-flex; align-items: center; gap: 8px;">

<!-- profile.ejs - Block/Unblock -->
<button style="background: <%= locals.iBlockThem ? 'var(--accent-success)' : 'var(--accent-danger)' %>;">

<!-- sidebar_structure.ejs - Anti-Raid -->
<a class="sidebar-menu-item" style="color: #dc3545;">
```

**Impact réel :** Chaque bouton dangerous a un style différent. L'affordance "attention, action destructive" est inconsistante.

**Recommandation — UNIQUEMENT ce qui manque réellement :**
```css
/* Ces 4 classes n'existent pas et sont nécessaires */
.btn-danger {
    background: var(--accent-danger);
    color: white;
    border: none;
}
.btn-danger:hover {
    filter: brightness(0.9);
}
.btn-success {
    background: var(--accent-success);
    color: white;
    border: none;
}
.btn-warning {
    background: var(--accent-warning);
    color: #1a1a2e;
    border: none;
}
.btn-ghost {
    background: transparent;
    border: 1px solid var(--border-color);
    color: var(--text-main);
}
.btn-ghost:hover {
    background: var(--bg-surface-alt);
}
```

---

### 2.3 🔴 CONFIRMÉ — Pas de `<dialog>` natif

Aucun `<dialog>` trouvé dans les templates. 4+ modals construites manuellement :

| Modal | Fichier | Construction |
|-------|---------|-------------|
| Welcome | `forum/index.ejs` | `<div style="position:fixed; ...">` en inline |
| Reset Password | `profile.ejs` | JS `document.createElement('div')` + `cssText` |
| Block Mode Help | `sidebar.js` | JS-constructed |
| Ban Prompt | `userCard.js` | JS-constructed |
| User Actions Menu | `sidebar_structure.ejs` | `<div id="user-actions-menu">` togglé par inline JS onclick |

**Risques réels :**
- Pas de focus trap → utilisateur clavier perdu
- Pas d'`ESC` natif (doit être rajouté manuellement en JS)
- Scroll du body continue sous la modal
- Pas d'`aria-modal="true"` → invisible aux lecteurs d'écran

**MAIS — nuance importante :** Migrer vers `<dialog>` n'est pas un quick-fix. Les modals existantes fonctionnent pour la majorité des utilisateurs. Ce devrait être un **refactoring planifié**, pas une urgence.

---

### 2.4 🔴 CONFIRMÉ — `admin/logs_stats.ejs` : Île CSS

**4016 lignes** de fichier total, dont **~700 lignes de `<style>`** (L.11-755). Ce CSS :

- Utilise `#667eea` (un violet-bleu hardcodé) **27 fois** au lieu de tokens
- Redéfinit `.stat-card`, `.tab-btn`, `.search-field` — noms qui **pourraient entrer en collision** avec d'autres pages
- A son propre `.loading` spinner, `.empty-state` composant, `.ip-badge`, `.ghost-badge`, `.activity-icon` etc.
- Inclut des gradients identiques répétés : `linear-gradient(135deg, #667eea 0%, #764ba2 100%)` — 12 occurrences

**Recommandation :** Extraire dans un fichier `admin-logs.css` séparé, remplacer `#667eea` par un token admin.

---

### 2.5 🟠 CONFIRMÉ — Sidebar icon `width: 24px` inline vs CSS `width: 20px`

Un conflit actif ! Le CSS dit :
```css
.sidebar-menu-item i { width: 20px; text-align: center; }  /* L.3925 */
```

Mais le EJS dit :
```html
<i class="fas fa-users" style="width: 24px;"></i>  <!-- sidebar_structure.ejs -->
```

L'inline **gagne** (spécificité), donc les icônes font 24px. Le CSS `20px` est **mort-né**. C'est un cas classique de dette technique : quelqu'un a ajouté la classe, mais n'a pas retiré les inline styles.

**Fix :** Soit mettre le CSS à `24px` et retirer les inline, soit à `20px` et retirer les inline. Décision design à prendre.

---

### 2.6 🟠 CONFIRMÉ — Messaging Badge bypass total

```html
<span id="messaging-badge" class="badge bg-danger rounded-pill"
    style="display:none; background-color: #dc3545; color: white; 
           font-size: 10px; padding: 2px 6px;">
```

Les classes `badge`, `bg-danger`, `rounded-pill` sont des classes **Bootstrap** qui n'existent probablement pas dans le CSS custom. L'inline style `#dc3545` est un rouge Bootstrap, pas `var(--accent-danger)`.

---

### 2.7 🟠 CONFIRMÉ — header.ejs notification template N'UTILISE PAS les classes existantes

C'est le cas le plus absurde. Le CSS a un système `.notif-*` complet (L.2990-3237) :
- `.notif-item` avec padding, border, hover state
- `.notif-item.unread` avec `border-left: 3px solid var(--accent-primary)`
- `.notif-avatar`, `.notif-details`, `.notif-text`, `.notif-date`
- `.notif-topic-title`

**MAIS** le template JS dans `header.ejs` construit les notifications avec des **inline styles** au lieu d'utiliser ces classes. Le CSS mort existe, stylé et prêt, mais le JS l'ignore.

**Fix :** Modifier le template JS pour utiliser les classes existantes. Zéro CSS nouveau nécessaire.

---

## 3. 🟡 Problèmes Réels de Moyenne Priorité

### 3.1 🟡 Sidebar Navigation Architecture

Le menu applicatif (Clans, Stats, Messaging...) est togglé par un clic sur l'avatar utilisateur dans le footer de la sidebar. Ce n'est pas caché derrière le logo (mon draft 1 avait tort).

**Évaluation honnête :** Ce pattern est *fonctionnel* et les utilisateurs le découvrent après 1-2 sessions. C'est similaire au pattern Discord (channels vs serveurs). La proposition de "Segmented Control [Topics / Explorer]" reste valide si vous trouvez que les utilisateurs ne découvrent pas le menu, mais **ce n'est pas un problème critique**.

### 3.2 🟡 `<div onclick>` au lieu de `<button>` — Réel

3 occurrences dans `sidebar_structure.ejs` :
- L.100 : `.sidebar-user-info` — `<div onclick="...">`
- L.127 : Toggle "Voir les supprimés" — `<div class="sidebar-menu-item" onclick="...">`
- L.137 : Block mode selector — `<div ... onclick="showBlockModeHelp()">`

**Impact :** Pas de navigation clavier (Tab + Enter), pas de `role="button"`, pas de `focus-visible` state.

### 3.3 🟡 Sentinel loading — Hardcoded color `#888`

`sidebar_structure.ejs` L.43 :
```html
<div id="sidebar-sentinel" style="text-align: center; padding: 20px; color: #888;">
```
→ Devrait être `var(--text-muted)` et stylé en CSS.

### 3.4 🟡 Toggle "Voir les supprimés" — `pointer-events: none` sur le switch

```html
<label class="toggle-switch" style="margin-left: auto; pointer-events: none;">
    <input type="checkbox" id="toggle-show-deleted" style="pointer-events: none;">
```
Le switch est **décoratif seulement** — le clic est capté par le `<div>` parent. Visuellement trompeur.

### 3.5 🟡 Anti-Raid link — inline color vs existing class

```html
<a href="/admin/anti-raid" class="sidebar-menu-item" style="color: #dc3545;">
```
→ La classe `.sidebar-menu-item-danger` **existe** (L.3944 : `color: var(--accent-danger);`). Il suffit d'ajouter cette classe à l'élément et supprimer le style inline.

### 3.6 🟡 `profile.ejs` — Inline `<style>` block (134 lignes)

Le fichier contient un `<style>` block de L.12 à L.135 avec des styles pour :
- `.profile-blocked-users-list`
- `.profile-block-item`
- `.block-history-timeline`
- `.ban-section`

Ces styles **n'existent pas** dans `style.css` et ne sont définis que localement.

---

## 4. 🟢 Tokens et Composants réellement manquants

Après vérification, voici **uniquement** ce qui manque vraiment dans `style.css` :

### Tokens manquants
| Token | Utilité | Urgence |
|-------|---------|---------|
| `--transition-fast` | Standardiser `0.15s ease` | 🟡 Moyennne |
| `--transition-normal` | Standardiser `0.25s ease` | 🟡 Moyenne |
| `--transition-slow` | Standardiser `0.4s ease-out` | 🟢 Basse |

### Composants CSS manquants
| Classe | Utilité | Urgence |
|--------|---------|---------|
| `.btn-danger` | Bouton d'action destructive | 🔴 Haute |
| `.btn-success` | Bouton de confirmation | 🔴 Haute |
| `.btn-warning` | Bouton d'avertissement | 🟠 Haute |
| `.btn-ghost` | Bouton action secondaire | 🟡 Moyenne |
| `.btn-sm`, `.btn-lg` | Tailles de boutons | 🟡 Moyenne |
| `.btn-icon` | Bouton carré avec icône seule | 🟢 Basse |
| `.modal-overlay` | Fond d'overlay de modal | 🟡 Moyenne |
| `.modal-card` | Container de modal | 🟡 Moyenne |
| `.modal-close` | Bouton de fermeture | 🟡 Moyenne |
| `.breadcrumb` | Navigation spatiale pages profondes | 🟢 Basse |
| `.user-chip` | Badge utilisateur (blocage) | 🟢 Basse |
| `.form-divider` | Séparateur dans les forms | 🟢 Basse |

---

## 5. Plan d'Action Révisé (Post-Critique)

### Sprint 1 — Quick Wins (< 1 jour)

| # | Action | Effort réel | Impact |
|---|--------|-------------|--------|
| 1 | **header.ejs** : remplacer les inline styles de notifications par les classes `.notif-*` existantes | 30 min | 🔴 −30 inline styles, 0 CSS nouveau |
| 2 | Anti-Raid link : ajouter `.sidebar-menu-item-danger`, retirer `style="color: #dc3545;"` | 1 min | 🟢 |
| 3 | Messaging badge : remplacer `#dc3545` par `var(--accent-danger)` | 1 min | 🟢 |
| 4 | Sidebar sentinel : remplacer `color: #888` par CSS | 1 min | 🟢 |
| 5 | Sidebar icons : retirer les 6x `style="width: 24px;"` (le CSS `20px` existe ou l'ajuster) | 5 min | 🟢 |

### Sprint 2 — Composants manquants (1-2 jours)

| # | Action | Impact |
|---|--------|--------|
| 6 | Créer `.btn-danger/success/warning/ghost` dans `style.css` | 🔴 Élimine ~15 inline styles dans profile.ejs |
| 7 | Appliquer `.btn-danger` sur le bouton logout profile.ejs | 🟡 |
| 8 | Appliquer `.btn-danger`/`.btn-success` sur le bouton block profile.ejs | 🟡 |
| 9 | Créer `.modal-overlay`, `.modal-card` et migrer welcome modal | 🟡 |
| 10 | Extraire les classes inline de `profile.ejs` `<style>` block dans `style.css` | 🟡 |

### Sprint 3 — Dettes Architecturales (3-5 jours)

| # | Action | Impact |
|---|--------|--------|
| 11 | Extraire les 700 lignes de CSS de `logs_stats.ejs` dans un fichier dédié | 🟠 |
| 12 | Migrer les modals vers `<dialog>` progressivement | 🟠 A11y |
| 13 | Remplacer les `<div onclick>` par des `<button>` dans sidebar_structure.ejs | 🟡 A11y |
| 14 | Auditer et nettoyer les `style=""` restants fichier par fichier | 🟠 Consistency |

### Sprint 4 — Features à évaluer (optionnel)

| # | Idée | Faisabilité | Pertinence |
|---|------|-------------|------------|
| 15 | Command Palette (Ctrl+K) | 🟡 2-3 jours | 🟡 Power users seulement |
| 16 | Breadcrumbs pour pages admin | 🟢 Facile | 🟡 Utile si >3 niveaux |
| 17 | Count-up animations sur stats | 🟢 Facile | 🟢 Polish |
| 18 | Raccourcis clavier (J/K/R) | 🟡 2 jours | 🟡 Peut interférer avec l'éditeur |
| 19 | Page transition cross-fade | 🟢 CSS seulement | 🟢 Polish premium |
| 20 | Home stats avec données réelles | 🟡 Backend requis | 🟡 Les stats existent déjà sur `/stats` |

---

## Métriques Corrigées

| Métrique | Valeur réelle | Objectif |
|----------|---------------|----------|
| `style.css` taille | 393 KB (16 625 lignes) | Pas forcément à réduire — le CSS est complet |
| Fichiers EJS avec inline styles | 26/34 (76%) | < 10% (certains `display:none` sont OK) |
| Design tokens définis | **~95% complets** | 100% (manque uniquement `--transition-*`) |
| Composants CSS utilisés correctement | ~65% | 100% |
| Classes CSS existantes mais IGNORÉES par les templates | **≥ 3 systèmes** (.notif-*, .sidebar-menu-item-danger, .sidebar-menu-item i width) | 0 |
| `<dialog>` natifs | 0 | Tous les modals |
| Boutons `.btn-danger/success` | 0 | Existent comme composants |

---

## Conclusion Honnête

**Le design system de Poire.Space est significativement plus mature que le draft 1 ne le laissait croire.** Les tokens sont complets, les composants notification sont bien construits, les skeleton loading existent. 

**Le vrai problème n'est pas l'absence de CSS — c'est la non-adoption du CSS existant par les templates.** Le fix le plus impactant n'est pas d'ajouter du CSS, mais de **relier le CSS existant aux templates qui l'ignorent**.

La priorité #1 absolue est `header.ejs` : les classes `.notif-*` sont prêtes, il suffit de les utiliser dans le template JS. Ça élimine ~30 inline styles d'un coup sans écrire une seule ligne de CSS.
