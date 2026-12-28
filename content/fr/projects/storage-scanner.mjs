// Scanner de stockage Azure, français. Une vignette sur la page d'accueil, sans page d'étude de cas.
export default {
  slug: 'storage-scanner',
  order: 7,
  title: "Scanner de stockage Azure",
  kind: "Projet d'entraînement, octobre 2025",
  short: "Une page web qui lit les comptes de stockage de mon abonnement Azure et signale ceux qui autorisent l'accès public ou le HTTP simple. Dans la démo, les comptes non sécurisés et le bouton de correction sont simulés : rien n'est modifié dans Azure.",
  stack: 'Python, Flask, Azure',
  cover: 'storage-scanner-app',
  coverAlt: "Le scanner après lecture de l'abonnement Azure : un compte de stockage trouvé, indiqué comme sécurisé.",
  repo: 'https://github.com/ridha-gn/azure-storage-security-scanner',
  extraLinks: [["Vidéo de démonstration", 'https://youtu.be/ic6CjzUQe8o']],
};
