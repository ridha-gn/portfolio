// SecureBank, français. Une vignette sur la page d'accueil, sans page d'étude de cas. Le dépôt était encore vide le 27/12/2026 : ajouter `repo` ici quand le code sera en ligne.
export default {
  slug: 'securebank',
  order: 3,
  wide: 'drawing',
  title: "SecureBank : une banque de démonstration, attaquée puis corrigée",
  kind: "Lab DevSecOps, décembre 2026",
  short: "Une petite banque de démonstration avec de vraies failles : le mot de passe circule en clair, et une injection SQL ouvre le compte admin. Un pipeline Jenkins avec Gitleaks, Bandit, Semgrep, Trivy et OWASP ZAP arrête le code vulnérable. Après correction, la connexion est chiffrée et la même attaque reçoit un 403 du pare-feu ModSecurity.",
  stack: 'Jenkins, Docker, Gitleaks, Bandit, Semgrep, Trivy, OWASP ZAP, ModSecurity, Wireshark',
  cover: 'securebank-before-after-fr',
  coverAlt: "Avant le pipeline, le mot de passe était lisible en HTTP et une injection SQL ouvrait le compte admin. Après, la connexion est chiffrée en HTTPS et la même injection reçoit un 403 du pare-feu.",
  extraLinks: [["Vidéo de démonstration, 4 minutes", 'https://youtu.be/4Nibhd0qVJc']],
};
