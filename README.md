# ComptaFlow — Frontend

## Présentation

ComptaFlow est une interface web de comptabilité destinée aux entreprises, aux PME et aux cabinets comptables. Elle permet de centraliser les factures et de consulter les documents comptables à partir des informations saisies.

## Fonctionnalités

- Tableau de bord financier : chiffre d'affaires, charges et résultat.
- Sélection de factures aux formats PDF, JPG et PNG.
- Formulaire de saisie et de validation des factures.
- Calcul des montants HT, TVA et TTC.
- Détection simple des doublons.
- Journal comptable, grand livre et balance.
- Bilan et CPC simplifiés.
- Impression et export en PDF via le navigateur.
- Interface responsive.
- Sauvegarde locale des données de démonstration.

## Technologies utilisées

- React.js
- JavaScript (JSX)
- CSS3
- Vite
- LocalStorage

## Installation

Prérequis : Node.js et npm.

Cloner le dépôt :

```bash
git clone https://github.com/saidoumehdi/mini-project.git
cd ComptaFlow
```

Remplacer `TON-USERNAME` par le nom d'utilisateur GitHub du propriétaire du dépôt.

Installer les dépendances et démarrer l'application :

```bash
npm install
npm run dev
```

Ouvrir l'adresse affichée dans le terminal.

## Structure du projet

```text
ComptaFlow/
├── src/
│   ├── App.jsx
│   ├── App.css
│   └── main.jsx
├── index.html
├── package.json
├── vite.config.js
├── .gitignore
└── README.md
```

## État du projet

Prototype frontend en cours de développement. Cette version utilise des données fictives et une saisie manuelle. Elle ne contient ni backend, ni extraction OCR, ni base de données distante. Les documents comptables générés sont des exemples simplifiés et non des états financiers officiels.
