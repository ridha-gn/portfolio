// Étude de cas SecureShip, français. Chaque fait vient du dépôt et de ses exécutions enregistrées.
// Blocs : { p } paragraphe, { ul } liste, { h } petit titre, { table }, { fig } image de public/img,
//         { replay } le dessin du pipeline avec ses exécutions enregistrées, { code } une commande, { links } liens de preuve.
const repo = 'https://github.com/ridha-gn/SecureShip';
const run = (id) => `${repo}/actions/runs/${id}`;

export default {
  slug: 'secureship',
  order: 1,
  featured: true,
  title: 'SecureShip',
  tagline: 'Un pipeline CI/CD qui refuse de livrer du code non sécurisé.',
  description: 'Étude de cas de SecureShip : un pipeline CI/CD protégé par six contrôles obligatoires et une barrière de sécurité, avec des images signées, un SBOM et une provenance de build, testé avec quatre vulnérabilités introduites volontairement.',
  summary: "Un petit service FastAPI est placé derrière six contrôles de sécurité et une barrière. Si un seul contrôle échoue, rien n'est publié. Je l'ai testé avec quatre modifications non sécurisées, et les quatre ont été bloquées.",
  stack: 'GitHub Actions, Docker, Python, FastAPI, Terraform, Semgrep, Gitleaks, Checkov, Trivy, Syft, OWASP ZAP, Cosign',
  facts: [
    ['Type', 'Projet personnel'],
    ['Date', 'Décembre 2026'],
    ['Plateforme', 'GitHub Actions, GitHub Container Registry, Render'],
    ['Application', 'Python 3.14, FastAPI, Docker'],
    ['Outils de sécurité', 'Semgrep, Gitleaks, Checkov, Trivy, Syft, OWASP ZAP, Cosign'],
    ['Réalisation', "Avec Claude Code comme assistant de programmation IA. GitHub l'indique comme coauteur des commits."],
  ],
  links: [
    ['Code sur GitHub', repo],
    ['API en ligne', 'https://secureship-7ttv.onrender.com/docs'],
    ['Version 1.1.0', `${repo}/releases/tag/v1.1.0`],
    ['Vidéo de démonstration, 4 min 35 s', `${repo}/releases/download/v1.1.0/secureship-demo.mp4`],
  ],
  liveNote: "L'API en ligne tourne sur une offre gratuite : elle se met en veille en cas d'inactivité. La première requête peut prendre environ une minute.",
  sections: [
    {
      id: 'problem',
      title: 'Le problème',
      blocks: [
        { p: "Des contrôles de sécurité qui s'exécutent après le déploiement, ou qui se contentent d'écrire un rapport que personne n'est obligé de lire, n'empêchent pas un logiciel non sécurisé d'être livré. Voici cinq types d'erreurs que je voulais bloquer." },
        { table: {
          head: ['Erreur', 'Exemple', 'Détectée ici par'],
          rows: [
            ['Code vulnérable', 'Une entrée utilisateur transmise à un shell', 'Semgrep'],
            ['Identifiants exposés', "Une clé d'API commitée dans Git", 'Gitleaks'],
            ['Infrastructure non sécurisée', 'Un bucket de stockage ouvert au public', 'Checkov'],
            ['Dépendances vulnérables', 'Une image de base avec une CVE connue', 'Trivy'],
            ["Failles visibles seulement à l'exécution", 'Une entrée non échappée renvoyée à un navigateur', 'OWASP ZAP'],
          ],
        } },
      ],
    },
    {
      id: 'objective',
      title: "L'objectif",
      blocks: [
        { p: "Placer, avant la livraison, un contrôle pour chacune de ces erreurs, et rendre la livraison impossible dès qu'un contrôle échoue. Ni un tableau de bord ni un avertissement : une barrière fermée." },
        { ul: [
          'Un seul verdict. Six jobs alimentent un unique job `Security Gate`, et la protection de branche exige ce seul job, y compris pour les administrateurs.',
          "Bloqué par construction. La publication dépend de la barrière et ne s'exécute que sur `main`. Une image qui échoue à un contrôle n'atteint jamais le registre.",
          'Des preuves plutôt que des affirmations. Chaque modification bloquée renvoie à son exécution réelle.',
        ] },
      ],
    },
    {
      id: 'architecture',
      title: "Comment tout s'assemble",
      blocks: [
        { p: "Voici le pipeline tel que cinq exécutions réelles l'ont laissé." },
        { replay: true, cap: "Chaque état a été lu dans l'exécution enregistrée sur GitHub. Le déploiement ne s'exécute jamais ici, parce qu'il est encore lancé à la main." },
        { p: "Cinq contrôles démarrent en parallèle à chaque push sur `main` et à chaque pull request vers `main`. L'attaque avec OWASP ZAP démarre dès que l'image est construite, parce qu'elle attaque précisément cette image. La barrière attend les six, y compris ceux qui échouent, si bien que chaque exécution se termine par un seul tableau qui dit ce qui est passé et ce qui a bloqué la livraison." },
        { p: "Après la barrière, l'image qui a été scannée est publiée dans GitHub Container Registry, puis signée et vérifiée par digest. Elle n'est jamais reconstruite. Un job distinct vérifie la signature. Le job de déploiement automatique, pas encore activé, en dépend." },
        { table: {
          head: ['Contrôle', 'Outil', 'Ce qui bloque la livraison'],
          rows: [
            ['Tests et lint', 'Pytest, Ruff', 'Un test en échec, une couverture inférieure à 90 % ou une erreur de lint'],
            ['Analyse statique', 'Semgrep', 'Toute détection de sévérité `ERROR` ou `WARNING`'],
            ['Détection de secrets', 'Gitleaks', "Tout secret dans l'historique de la modification"],
            ['Infrastructure as code', 'Checkov', 'Tout contrôle en échec, ou un Terraform invalide'],
            ["Scan de l'image", 'Trivy', 'Toute vulnérabilité `HIGH` ou `CRITICAL` qui a un correctif'],
            ["Attaque de l'application en fonctionnement", 'OWASP ZAP', "Une alerte de risque moyen ou supérieur, ou un scan qui n'a pas atteint l'API"],
          ],
        } },
        { h: "L'application" },
        { p: "L'application livrée est volontairement petite : un service FastAPI qui enregistre des constats de sécurité. La lecture est ouverte à tous. L'écriture exige une clé d'API, et si aucune clé n'est configurée, les endpoints d'écriture sont désactivés, pas laissés ouverts. Son endpoint `/info` indique le commit à partir duquel l'image en service a été construite." },
        { fig: 'secureship-09-live-api-docs', alt: "La documentation interactive de l'API du service SecureShip déployé, qui liste les endpoints système et ceux des constats de sécurité.", cap: "Le service déployé. Le sujet, c'est le pipeline ; l'application est ce qu'il protège." },
      ],
    },
    {
      id: 'attacks',
      title: 'Quatre attaques, quatre pull requests bloquées',
      blocks: [
        { p: "Une barrière qui ne s'est jamais fermée ne prouve rien. J'ai donc ouvert quatre pull requests, chacune avec une vraie vulnérabilité. Le code non sécurisé a été écrit pour le test et n'a jamais été fusionné ni déployé, et la clé exposée est une chaîne aléatoire qui n'appartient à aucun service." },
        { h: "Une clé d'API exposée" },
        { p: "Un client de paiement avec la clé écrite dans le code source. Gitleaks a échoué, la barrière s'est fermée et rien n'a été publié. Le rapport indique le fichier et la ligne, et masque la clé. Le correctif lit la clé depuis l'environnement et retire le commit de l'historique de la branche." },
        { fig: 'secureship-02-blocked-secret-gitleaks', alt: "Exécution 9 de GitHub Actions : la détection de secrets avec Gitleaks a échoué, la Security Gate a échoué, la publication et le déploiement n'ont pas été exécutés.", cap: 'Exécution 9. Gitleaks échoue, la Security Gate échoue, et les deux jobs suivants ne sont pas exécutés.' },
        { links: [['Pull request 1', `${repo}/pull/1`], ['Exécution bloquée', run('51664356957')], ['Exécution réussie après le correctif', run('51665995017')]] },
        { h: 'Une injection de commande' },
        { p: "Un endpoint transmettait directement l'entrée de l'appelant à une commande shell. Semgrep l'a signalé, et Ruff aussi dans le job de tests : deux outils indépendants ont détecté la même erreur. Le correctif supprime l'appel au shell et n'accepte qu'une adresse publique valide." },
        { fig: 'secureship-03-blocked-injection-semgrep', alt: "Exécution 10 de GitHub Actions : les tests et le lint ont échoué, l'analyse statique avec Semgrep a échoué, la Security Gate a échoué.", cap: 'Exécution 10. Semgrep et le linter échouent tous les deux.' },
        { links: [['Pull request 2', `${repo}/pull/2`], ['Exécution bloquée', run('51664362332')], ['Exécution réussie après le correctif', run('51665975268')]] },
        { h: 'Un bucket de stockage public' },
        { p: "Du Terraform qui désactivait les quatre protections contre l'accès public d'un bucket S3. Cinq contrôles de Checkov ont échoué. Le correctif accorde à la place l'accès à des comptes partenaires précis ; cette version a passé les contrôles et a été fusionnée. Le Terraform est un exemple : il est scanné et validé, jamais appliqué, donc aucun bucket n'existe." },
        { fig: 'secureship-04-blocked-public-bucket-checkov', alt: "Exécution 11 de GitHub Actions : le scan de l'infrastructure avec Checkov a échoué et la Security Gate a échoué.", cap: 'Exécution 11. Checkov échoue, la Security Gate échoue.' },
        { links: [['Pull request 3', `${repo}/pull/3`], ['Exécution bloquée', run('51664370328')], ['Exécution réussie après le correctif', run('51665813784')]] },
        { h: 'Cross-site scripting (XSS)' },
        { p: "Une page de recherche renvoyait le texte du visiteur sous forme de HTML. Les tests, le linter et Semgrep n'ont rien signalé. Seul OWASP ZAP, qui attaque l'application en fonctionnement, a signalé un cross-site scripting réfléchi à risque élevé. Le correctif renvoie du JSON, donc un navigateur ne traite jamais le texte comme du balisage." },
        { fig: 'secureship-11-blocked-xss-zap', alt: "Exécution 27 de GitHub Actions : tous les contrôles statiques sont passés, le test dynamique avec OWASP ZAP a échoué, la Security Gate a échoué, et la publication, la vérification et le déploiement n'ont pas été exécutés.", cap: "Exécution 27. Cinq contrôles au vert, et un au rouge : l'attaque de l'application en fonctionnement." },
        { links: [['Pull request 8', `${repo}/pull/8`], ['Exécution bloquée', run('51804796668')], ['Exécution réussie après le correctif', run('51805223675')]] },
      ],
    },
    {
      id: 'lessons',
      title: "Ce qui a mal tourné, et ce que j'ai appris",
      blocks: [
        { p: "La partie utile de ce projet, ce n'étaient pas les exécutions au vert. C'était de découvrir qu'un contrôle peut passer, ou échouer, pour la mauvaise raison." },
        { ul: [
          "La barrière s'est fermée pour la mauvaise raison. La première exécution avec le cross-site scripting a bien été bloquée, mais par un en-tête de sécurité trop faible, pas par la faille elle-même : la politique de scan d'API par défaut de ZAP laisse de côté la règle de cross-site scripting. J'ai activé le jeu de règles complet ([pull request 9](https://github.com/ridha-gn/SecureShip/pull/9)), et l'exécution suivante du test a signalé la faille elle-même.",
          "ZAP ne testait presque rien. Ses premiers scans envoyaient des requêtes invalides, donc les endpoints d'écriture répondaient par des erreurs et n'étaient jamais vraiment testés. Le scan envoie maintenant des exemples valides avec de vrais ID, et le build échoue sauf si un `POST`, un `PATCH` et un `DELETE` ont réussi.",
          "Un scanner a ignoré un fichier sans le dire. Checkov ne connaît pas la permission `attestations` de GitHub et ignore en silence un workflow qui l'utilise. Le pipeline scanne maintenant sa propre copie du workflow, avec cette ligne mise en commentaire.",
          "La documentation en disait plus que le pipeline n'en faisait. Une ancienne version du README décrivait le déploiement automatique comme fonctionnel. Il n'avait jamais été exécuté, j'ai donc corrigé le texte ([pull request 12](https://github.com/ridha-gn/SecureShip/pull/12)).",
        ] },
        { p: "La leçon que je retiens : un contrôle au vert ne veut rien dire si le contrôle ne s'est pas exécuté. C'est tout aussi vrai d'une phrase dans un README." },
      ],
    },
    {
      id: 'supply-chain',
      title: "Signé, avec preuve d'origine",
      blocks: [
        { p: "Franchir la barrière n'est pas la fin. Chaque image publiée est signée avec Cosign en mode sans clé (keyless) : Sigstore émet un certificat valable quelques minutes et lié à ce workflow, il n'y a donc aucune clé privée à stocker ni à renouveler, et aucune qui puisse fuiter. L'image porte aussi un SBOM CycloneDX produit avec Syft et sa provenance de build, tous deux sous forme d'attestations signées." },
        { p: "N'importe qui peut vérifier d'où vient une image avec une seule commande. J'ai testé cette vérification dans les deux sens." },
        { code: 'gh attestation verify oci://ghcr.io/ridha-gn/secureship:<commit> \\\n  --repo ridha-gn/SecureShip \\\n  --signer-workflow ridha-gn/SecureShip/.github/workflows/pipeline.yml' },
        { ul: [
          "L'image signée de la version 1.1.0 est acceptée.",
          "Une image plus ancienne, publiée avant la mise en place de la signature, est rejetée : aucune attestation n'est trouvée.",
          "L'image signée, vérifiée par rapport à un autre commit, est rejetée.",
        ] },
        { fig: 'secureship-08-artifacts-and-sbom', alt: "Les artefacts conservés par une exécution du pipeline : les rapports de Checkov, Gitleaks, Semgrep et Trivy, les rapports de tests, l'image scannée et le SBOM au format CycloneDX.", cap: "Chaque exécution conserve ses rapports de scan et son SBOM pendant 90 jours." },
        { p: "Un second workflow refait la vérification de signature et le scan Trivy sur l'image qui est en ligne. Sa première exécution a échoué pour une vraie raison : l'image en ligne avait été publiée avant la mise en place de la signature, donc le scan l'a rejetée et a ouvert automatiquement une issue. J'ai ensuite déployé une image signée, et le scan est passé. Ce workflow est planifié tous les lundis ; les premières exécutions ont été lancées à la main." },
      ],
    },
    {
      id: 'details',
      title: 'Des décisions qui passent facilement inaperçues',
      blocks: [
        { ul: [
          "Chaque action GitHub est épinglée sur le SHA d'un commit, les outils sont figés sur une version précise, et chaque job ne reçoit que les permissions dont il a besoin.",
          'Le conteneur utilise une image de base Alpine épinglée par digest, des dépendances vérifiées par hash, un utilisateur non root et un healthcheck.',
          'Les seuils de Semgrep, Trivy et ZAP sont des variables en haut du workflow, et chaque exception est écrite à côté du code, avec sa raison.',
          "Des règles Semgrep personnalisées, avec leurs propres tests, s'ajoutent aux packs de règles de la communauté.",
          "Les 48 tests couvrent tout le code de l'application. Le pipeline échoue en dessous de 90 %.",
        ] },
      ],
    },
    {
      id: 'limits',
      title: "Ce qu'il ne fait pas",
      blocks: [
        { p: "C'est une démonstration, et je préfère en énumérer les limites moi-même." },
        { ul: [
          "Le déploiement est lancé à la main. Le job de déploiement automatique est écrit, mais il n'a jamais été exécuté, donc je ne prétends pas qu'il fonctionne.",
          "L'hébergeur ne vérifie pas les signatures. Le pipeline et le scan hebdomadaire le font, mais Render exécuterait une image non signée.",
          "Le Terraform est scanné, jamais appliqué. Aucune ressource AWS n'existe, donc la posture cloud réelle n'est pas testée.",
          "Rien ne surveille le conteneur après son démarrage. Il n'y a aucune protection à l'exécution.",
          "L'authentification repose sur une seule clé d'API partagée, sans utilisateurs, ni rôles, ni limitation de débit.",
          "Les scanners trouvent des motifs connus. Ils ne prouvent pas qu'il n'existe aucune vulnérabilité.",
        ] },
        { h: 'Prochaines étapes' },
        { ul: [
          'Activer le déploiement automatique et le vérifier de bout en bout.',
          "Faire tourner l'application sur Kubernetes, avec une politique d'admission qui rejette les images non signées.",
          'Générer la provenance dans un workflow isolé et réutilisable (SLSA Build Level 3).',
          "Ajouter une détection à l'exécution, sujet que j'étudie en ce moment.",
        ] },
      ],
    },
  ],
};
