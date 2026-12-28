// Service de Policy-as-Code (projet de fin d'études), français. Les faits viennent du dépôt et de son rapport.
const repo = 'https://github.com/ridha-gn/devsecops-policy-service';

export default {
  slug: 'policy-as-code',
  order: 2,
  title: 'Service de Policy-as-Code',
  kind: "Projet de fin d'études de licence, 2026",
  tagline: "Une seule API qui répond « autoriser » ou « bloquer » pour le code d'infrastructure.",
  description: "Étude de cas d'un projet de fin d'études : un service FastAPI qui vérifie du Terraform, des Dockerfiles et du YAML Kubernetes selon 103 règles de sécurité et répond « autoriser » ou « bloquer », utilisé depuis un pipeline Jenkins, un tableau de bord et une extension VS Code.",
  summary: "Mon projet de fin d'études de licence à l'ISITCOM. Un service FastAPI lit du Terraform, des Dockerfiles et du YAML Kubernetes, les vérifie selon 103 règles de sécurité et répond « autoriser » ou « bloquer ». Un pipeline Jenkins, un tableau de bord web et une extension VS Code appellent tous la même API.",
  short: "Mon projet de fin d'études de licence. Une API lit du Terraform, des Dockerfiles et du YAML Kubernetes, les compare à 103 règles de sécurité et répond « autoriser » ou « bloquer ». Note obtenue : 18 sur 20.",
  cover: 'policy-01-dashboard-block',
  coverAlt: "Le tableau de bord du service après le scan d'un exemple Terraform : la réponse est « bloquer », avec la liste des règles enfreintes.",
  stack: 'Python, FastAPI, Jenkins, Prometheus, Grafana, Docker',
  repo,
  extraLinks: [['Vidéo de démonstration', 'https://youtu.be/fwBqOfDcpqw'], ['Rapport (PDF)', 'https://drive.google.com/file/d/1foDESusoE8_JonZbIaH2v2PpVMLBwajr/view']],
  facts: [
    ['Type', "Projet de fin d'études de licence, projet individuel"],
    ['Lieu', 'ISITCOM, Hammam Sousse'],
    ['Date', 'Février à juin 2026'],
    ['Note', '18 sur 20'],
    ['Service', 'Python, FastAPI, SQLite, Docker'],
    ['Autour du service', 'Jenkins, Prometheus, Grafana, une extension VS Code'],
    ['Statut', "Démonstration locale, jamais déployée."],
  ],
  links: [
    ['Code sur GitHub', repo],
    ['Vidéo de démonstration', 'https://youtu.be/fwBqOfDcpqw'],
    ['Rapport (PDF)', 'https://drive.google.com/file/d/1foDESusoE8_JonZbIaH2v2PpVMLBwajr/view'],
  ],
  sections: [
    {
      id: 'problem',
      title: 'Le problème',
      blocks: [
        { p: "Les erreurs dans le code d'infrastructure sont petites et coûtent cher : un bucket de stockage laissé public, un groupe de sécurité ouvert à tout Internet, un conteneur qui tourne en root, un mot de passe écrit dans un fichier. Elles arrivent en production parce que la revue de sécurité se fait à la main, et tard." },
      ],
    },
    {
      id: 'objective',
      title: "L'objectif",
      blocks: [
        { p: 'Un seul service auquel chaque étape de la livraison peut poser la même question : ce code peut-il être déployé ? La réponse est `ALLOW` ou `BLOCK`, avec la raison de chaque détection et un correctif proposé.' },
        { p: "L'éditeur, le tableau de bord et le pipeline appellent tous la même API, donc un développeur obtient la même réponse à chaque étape." },
      ],
    },
    {
      id: 'architecture',
      title: 'Fonctionnement',
      blocks: [
        { table: {
          head: ['Couche', "Ce qu'elle fait"],
          rows: [
            ['API', "Des routes FastAPI pour analyser du code, le corriger, lire l'historique des scans et exporter des métriques"],
            ['Analyse syntaxique', 'Le Terraform, les Dockerfiles et le YAML Kubernetes sont lus et convertis en une seule liste commune de ressources'],
            ['Moteur de politiques', "103 règles, chacune étant une petite classe Python avec une sévérité. L'appelant choisit la sévérité à partir de laquelle la réponse devient `BLOCK`"],
            ['Historique et rapports', 'Chaque scan est stocké dans SQLite et compté pour Prometheus ; un rapport HTML présente le plus récent'],
          ],
        } },
        { fig: 'policy-01-dashboard-block', alt: "Le tableau de bord du moteur de politiques après le scan d'un exemple Terraform : une liste de violations, comme une base de données publique et un bucket S3 public, et le verdict BLOCK.", cap: "Le tableau de bord après le scan d'un exemple Terraform : 19 violations, verdict `BLOCK`. Les clés de l'exemple sont les exemples publics de la documentation AWS." },
        { h: 'Dans le pipeline' },
        { p: "Un pipeline Jenkins de démonstration envoie un fichier Terraform au service à chaque build. Un `BLOCK` fait échouer l'étape Security Scan. Les étapes de build et de déploiement qui suivent sont fictives." },
        { fig: 'policy-02-jenkins-blocked', alt: "Vue par étapes de Jenkins pour un pipeline de démonstration : l'étape Security Scan est rouge à chaque build, et les étapes Build et Deploy qui suivent sont marquées en échec.", cap: "Jenkins, avec du Terraform non sécurisé dans le dépôt : chaque build s'arrête à Security Scan." },
        { h: "Dans l'éditeur" },
        { p: 'Une petite extension VS Code scanne le fichier ouvert et affiche les détections là où le code est écrit, avant tout commit.' },
        { fig: 'policy-03-vscode-violations', alt: "VS Code affichant un fichier Terraform et une notification de l'extension : 19 violations trouvées, BLOCK.", cap: "Le même fichier dans VS Code : l'extension signale 19 violations." },
        { h: 'Mesures' },
        { p: 'Le service exporte ses propres compteurs, et un tableau de bord Grafana montre combien de scans ont été bloqués ou autorisés, et quelles règles se déclenchent le plus.' },
        { fig: 'policy-04-grafana', alt: "Un tableau de bord Grafana avec quatre chiffres : 43 scans au total, 30 déploiements bloqués, 13 autorisés et un taux de blocage de 69,8 pour cent, au-dessus d'un graphique des violations par règle.", cap: 'Grafana après les exécutions de démonstration : 43 scans, 30 bloqués, 13 autorisés.' },
      ],
    },
    {
      id: 'built',
      title: "Ce que j'ai construit",
      blocks: [
        { ul: [
          '103 règles pour les ressources AWS dans Terraform, les instructions de Dockerfile et les pods Kubernetes, de la sévérité critique à la sévérité faible.',
          'Des corrections automatiques pour 15 des règles, avec un diff des changements dans le tableau de bord.',
          'Une connexion avec des mots de passe hachés et quatre rôles, vérifiés sur chaque route qui analyse, corrige ou lit des données.',
          'Un historique des scans, limité à leurs propres scans pour les développeurs, un rapport HTML et des métriques Prometheus.',
          "Une image de conteneur qui s'exécute avec un utilisateur non root.",
        ] },
        { fig: 'policy-05-autofix-diff', alt: 'Le tableau de bord après une correction automatique : sept corrections appliquées, affichées sous forme de diff où les clés codées en dur deviennent des variables et où un bucket public devient privé.', cap: 'Correction automatique sur le même exemple : sept modifications, affichées sous forme de diff.' },
      ],
    },
    {
      id: 'limits',
      title: "Ce qu'il ne fait pas",
      blocks: [
        { p: "J'ai relu ce projet avec le regard que j'ai aujourd'hui. Voici ses limites." },
        { ul: [
          "Il n'a jamais tourné ailleurs que sur ma machine. Il n'y a pas de déploiement public, ni de pipeline sur GitHub qui exécute ses tests.",
          "Les 103 règles ne sont pas toutes opérationnelles. Certaines ne reçoivent jamais de l'analyseur les données dont elles ont besoin, donc elles ne peuvent pas se déclencher ; quelques-unes se déclenchent sur tous les conteneurs.",
          "Les contrôles de rôles sont arrivés tard. Les tests, l'extension, les exemples de pipeline et la configuration de Prometheus ont été écrits avant et n'envoient aucun jeton, donc ils doivent être mis à jour pour fonctionner avec le code actuel.",
          "La correction automatique remplace du texte à l'aide de motifs. Elle ne réécrit pas le fichier à partir de sa structure. Dans le code actuel, elle échoue sur les fichiers qui contiennent des clés ou des mots de passe en dur.",
          "La plupart des règles concernent AWS. Trois seulement concernent Azure ou Google Cloud.",
          'Il est livré avec un compte administrateur par défaut et une clé de signature de secours. Les deux doivent disparaître avant tout usage réel.',
          'Les numéros de ligne des détections sont approximatifs.',
        ] },
        { h: 'Ce qui a changé dans SecureShip' },
        { p: "Dans [SecureShip](/projects/secureship/), j'ai fait le choix inverse : des scanners reconnus au lieu de mes propres règles, un pipeline qui s'exécute en public, et un lien vers l'exécution enregistrée pour chaque modification bloquée." },
      ],
    },
  ],
};
