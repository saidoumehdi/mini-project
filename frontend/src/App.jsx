import { useState, useEffect } from "react";
import "./App.css";

// Les différentes pages de notre plateforme
const pages = [
  "Tableau de bord",
  "Factures",
  "Journal comptable",
  "Grand livre",
  "Balance",
  "Bilan",
  "CPC"
];

// Fonction permettant d'afficher les montants en dirhams
const dh = n => Number(n).toLocaleString("fr-FR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
}) + " DH";

const arrondi = n => Math.round(n * 100) / 100;

const somme = (liste, fn) =>
  arrondi(liste.reduce((s, x) => s + fn(x), 0));

const dateDuJour = () =>
  new Date().toISOString().slice(0, 10);

// Données fictives pour tester notre application
const exemples = [
  {
    id: 1,
    date: dateDuJour(),
    numero: "FAC-001",
    tiers: "Atlas Services",
    type: "Vente",
    ht: 12000,
    tva: 20
  },
  {
    id: 2,
    date: dateDuJour(),
    numero: "FAC-002",
    tiers: "Maroc Fournitures",
    type: "Achat",
    ht: 4000,
    tva: 20
  }
];

// Valeurs initiales du formulaire
const formVide = {
  date: dateDuJour(),
  numero: "",
  tiers: "",
  type: "Vente",
  ht: "",
  tva: 20
};

// Composant réutilisable pour afficher les tableaux
function Tableau({ colonnes, lignes }) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            {colonnes.map(c => (
              <th key={c}>{c}</th>
            ))}
          </tr>
        </thead>

        <tbody>
          {lignes.map((ligne, i) => (
            <tr key={i}>
              {ligne.map((valeur, j) => (
                <td key={j}>{valeur}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Composant principal de l'application
export default function App() {

  // useState permet de gérer et modifier les données
  const [page, setPage] = useState("Tableau de bord");

  const [factures, setFactures] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("comptaflow-react")
      ) || exemples;
    } catch {
      return exemples;
    }
  });

  const [fichier, setFichier] = useState(null);
  const [form, setForm] = useState(formVide);
  const [message, setMessage] = useState("");

  // useEffect conserve les données dans le navigateur
  useEffect(() => {
    try {
      localStorage.setItem(
        "comptaflow-react",
        JSON.stringify(factures)
      );
    } catch {
      // Le stockage peut être désactivé
    }
  }, [factures]);

  // Modification des champs du formulaire
  function modifier(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  }

  // Sélectionner une facture depuis l'ordinateur
  function choisirFichier(e) {
    const document = e.target.files[0];

    if (!document) return;

    if (
      !/\.(pdf|png|jpe?g)$/i.test(document.name) ||
      document.size > 10 * 1024 * 1024
    ) {
      setFichier(null);
      e.target.value = "";

      setMessage(
        "Choisissez un PDF ou une image de moins de 10 Mo."
      );
      return;
    }

    // Pour le moment, aucun OCR ni envoi au serveur
    setFichier(document);

    setMessage(
      "Fichier sélectionné. Saisissez ses informations."
    );
  }

  // Fonction permettant d'ajouter une facture
  function ajouterFacture(e) {

    // Empêcher le rechargement de la page
    e.preventDefault();

    if (
      !form.numero.trim() ||
      !form.tiers.trim() ||
      Number(form.ht) <= 0
    ) return;

    // Vérification des doublons
    if (factures.some(f =>
      f.numero === form.numero.trim() &&
      f.tiers === form.tiers.trim()
    )) {
      setMessage("Cette facture existe déjà.");
      return;
    }

    // Ajouter la nouvelle facture au tableau
    setFactures(prev => [
      ...prev,
      {
        ...form,
        id: crypto.randomUUID(),
        numero: form.numero.trim(),
        tiers: form.tiers.trim(),
        ht: arrondi(Number(form.ht)),
        tva: Number(form.tva),
        piece: fichier?.name || ""
      }
    ]);

    setForm(formVide);
    setFichier(null);
    e.target.reset();

    setMessage(
      "Facture ajoutée. Les documents ont été actualisés."
    );
  }

  // Génération des écritures comptables simplifiées
  const journal = factures.flatMap(f => {

    const taxe = arrondi(f.ht * f.tva / 100);
    const ttc = arrondi(f.ht + taxe);

    const ligne = (compte, debit, credit) => ({
      date: f.date,
      numero: f.numero,
      compte,
      debit,
      credit
    });

    // Si la facture correspond à une vente
    if (f.type === "Vente") {
      return [
        ligne("Clients", ttc, 0),
        ligne("Ventes", 0, f.ht),
        ligne("TVA facturée", 0, taxe)
      ];
    }

    // Si la facture correspond à un achat à crédit
    return [
      ligne("Charges", f.ht, 0),
      ligne("TVA récupérable", taxe, 0),
      ligne("Fournisseurs", 0, ttc)
    ];
  });

  // Récupération des différents comptes comptables
  const comptes = [
    ...new Set(journal.map(l => l.compte))
  ];

  // Génération de la balance comptable
  const balance = comptes.map(compte => {

    const lignes = journal.filter(
      l => l.compte === compte
    );

    return {
      compte,
      debit: somme(lignes, l => l.debit),
      credit: somme(lignes, l => l.credit)
    };
  });

  // Calcul des indicateurs financiers
  const ventes = somme(
    factures.filter(f => f.type === "Vente"),
    f => f.ht
  );

  const charges = somme(
    factures.filter(f => f.type === "Achat"),
    f => f.ht
  );

  const resultat = arrondi(ventes - charges);

  // Fonction qui calcule le solde d'un compte
  const solde = compte => {

    const c = balance.find(
      b => b.compte === compte
    );

    return c ? arrondi(c.debit - c.credit) : 0;
  };

  // Calcul du bilan simplifié
  const actif = arrondi(
    solde("Clients") +
    solde("TVA récupérable")
  );

  const passif = arrondi(
    -solde("Fournisseurs") -
    solde("TVA facturée") +
    resultat
  );

  const totalDebit = somme(journal, l => l.debit);
  const totalCredit = somme(journal, l => l.credit);

  // Fonction d'affichage de la liste des factures
  function listeFactures() {
    return (
      <Tableau
        colonnes={[
          "N° facture",
          "Client / Fournisseur",
          "Type",
          "Montant HT",
          "Montant TTC"
        ]}
        lignes={factures.map(f => [
          f.numero,
          f.tiers,
          f.type,
          dh(f.ht),
          dh(f.ht + arrondi(f.ht * f.tva / 100))
        ])}
      />
    );
  }

  // Interface graphique de notre plateforme
  return (
    <div className="application">

      {/* Menu latéral */}
      <aside className="sidebar">

        <h2>
          <span className="logo">C</span>
          ComptaFlow
        </h2>

        <p>Espace entreprise</p>

        <nav>
          {pages.map(nom => (
            <button
              key={nom}
              onClick={() => setPage(nom)}
              className={page === nom ? "actif" : ""}
            >
              {nom}
            </button>
          ))}
        </nav>

        <small>Mode démonstration · Maroc</small>

      </aside>

      {/* Contenu principal */}
      <main>

        <header className="entete">
          <div>
            <span>Comptabilité / {page}</span>
            <h1>{page}</h1>
          </div>

          <button
            className="primaire"
            onClick={() => setPage("Factures")}
          >
            + Nouvelle facture
          </button>
        </header>

        {/* Page tableau de bord */}
        {page === "Tableau de bord" && (
          <>
            <div className="cartes">

              {[
                ["Chiffre d'affaires", dh(ventes)],
                ["Charges", dh(charges)],
                ["Résultat simplifié", dh(resultat)],
                ["Factures", factures.length]
              ].map(([titre, valeur]) => (

                <div className="carte" key={titre}>
                  <p>{titre}</p>
                  <strong>{valeur}</strong>
                </div>

              ))}

            </div>

            <section className="panneau">
              <h2>Factures enregistrées</h2>
              {listeFactures()}
            </section>
          </>
        )}

        {/* Page d'importation des factures */}
        {page === "Factures" && (
          <>
            <section className="panneau">

              <h2>Importer et valider une facture</h2>

              <form onSubmit={ajouterFacture}>

                <label className="depot">

                  Sélectionner une facture PDF, JPG ou PNG

                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={choisirFichier}
                  />

                  {fichier && <b>{fichier.name}</b>}

                </label>

                <div className="grille-form">

                  <label>
                    N° facture
                    <input
                      name="numero"
                      value={form.numero}
                      onChange={modifier}
                      required
                    />
                  </label>

                  <label>
                    Date
                    <input
                      name="date"
                      type="date"
                      value={form.date}
                      onChange={modifier}
                      required
                    />
                  </label>

                  <label>
                    Client ou fournisseur
                    <input
                      name="tiers"
                      value={form.tiers}
                      onChange={modifier}
                      required
                    />
                  </label>

                  <label>
                    Nature de l'opération
                    <select
                      name="type"
                      value={form.type}
                      onChange={modifier}
                    >
                      <option>Vente</option>
                      <option>Achat</option>
                    </select>
                  </label>

                  <label>
                    Montant HT (DH)
                    <input
                      name="ht"
                      type="number"
                      min=".01"
                      step=".01"
                      value={form.ht}
                      onChange={modifier}
                      required
                    />
                  </label>

                  <label>
                    TVA (%)
                    <input
                      name="tva"
                      type="number"
                      min="0"
                      max="100"
                      step=".01"
                      value={form.tva}
                      onChange={modifier}
                      required
                    />
                  </label>

                  <label>
                    Montant TTC

                    <strong>
                      {dh(
                        Number(form.ht) +
                        arrondi(
                          Number(form.ht) *
                          Number(form.tva) / 100
                        )
                      )}
                    </strong>
                  </label>

                </div>

                <button className="primaire" type="submit">
                  Valider la facture
                </button>

                <p role="status" className="message">
                  {message}
                </p>

              </form>

            </section>

            <section className="panneau">
              <h2>Liste des factures</h2>
              {listeFactures()}
            </section>

          </>
        )}

        {/* Page journal comptable */}
        {page === "Journal comptable" && (
          <section className="panneau">

            <Tableau
              colonnes={[
                "Date", "Pièce", "Compte", "Débit", "Crédit"
              ]}
              lignes={[
                ...journal.map(l => [
                  l.date,
                  l.numero,
                  l.compte,
                  dh(l.debit),
                  dh(l.credit)
                ]),
                [
                  "Total", "", "",
                  dh(totalDebit),
                  dh(totalCredit)
                ]
              ]}
            />

          </section>
        )}

        {/* Page grand livre */}
        {page === "Grand livre" && comptes.map(compte => (

          <section className="panneau" key={compte}>

            <h2>{compte}</h2>

            <Tableau
              colonnes={["Pièce", "Débit", "Crédit"]}
              lignes={journal
                .filter(l => l.compte === compte)
                .map(l => [
                  l.numero,
                  dh(l.debit),
                  dh(l.credit)
                ])}
            />

          </section>

        ))}

        {/* Page balance comptable */}
        {page === "Balance" && (
          <section className="panneau">

            <Tableau
              colonnes={[
                "Compte",
                "Débit",
                "Crédit",
                "Solde débiteur",
                "Solde créditeur"
              ]}
              lignes={balance.map(c => [
                c.compte,
                dh(c.debit),
                dh(c.credit),
                dh(Math.max(0, c.debit - c.credit)),
                dh(Math.max(0, c.credit - c.debit))
              ])}
            />

          </section>
        )}

        {/* Page bilan */}
        {page === "Bilan" && (
          <div className="deux-colonnes">

            <section className="panneau">

              <h2>Actif</h2>

              <Tableau
                colonnes={["Poste", "Montant"]}
                lignes={[
                  ["Clients", dh(solde("Clients"))],
                  [
                    "TVA récupérable",
                    dh(solde("TVA récupérable"))
                  ],
                  ["Total actif", dh(actif)]
                ]}
              />

            </section>

            <section className="panneau">

              <h2>Passif et résultat</h2>

              <Tableau
                colonnes={["Poste", "Montant"]}
                lignes={[
                  ["Fournisseurs", dh(-solde("Fournisseurs"))],
                  ["TVA facturée", dh(-solde("TVA facturée"))],
                  ["Résultat", dh(resultat)],
                  ["Total", dh(passif)]
                ]}
              />

            </section>

          </div>
        )}

        {/* Page compte de produits et charges */}
        {page === "CPC" && (
          <section className="panneau">

            <Tableau
              colonnes={["Libellé", "Montant"]}
              lignes={[
                ["Produits", dh(ventes)],
                ["Charges", dh(charges)],
                ["Résultat simplifié", dh(resultat)]
              ]}
            />

          </section>
        )}

        {/* Bouton permettant d'imprimer les documents */}
        {[
          "Journal comptable",
          "Grand livre",
          "Balance",
          "Bilan",
          "CPC"
        ].includes(page) && (

          <button
            className="primaire"
            onClick={() => window.print()}
          >
            Imprimer / PDF
          </button>

        )}

        <p className="note">
          Prototype pédagogique : données fictives,
          saisie manuelle et écritures simplifiées.
          Les documents ne remplacent pas des états
          comptables réels.
        </p>

      </main>

    </div>
  );
}