// Détecteur de secrets, français. Une vignette sur la page d'accueil, sans page d'étude de cas.
export default {
  slug: 'secret-detector',
  order: 6,
  title: "Détecteur de secrets",
  kind: "Projet d'entraînement, novembre 2025",
  short: "Un petit outil web qui lit un fichier et montre les secrets oubliés dedans : clés AWS et Azure, mots de passe, clés privées et jetons. Il masque la valeur trouvée, pour que le rapport ne divulgue rien.",
  stack: 'Python, FastAPI, Docker',
  cover: 'secret-detector-app',
  coverAlt: "Le résultat du scan du fichier de démonstration : cinq secrets trouvés, dont une clé AWS et un mot de passe, chacun avec sa gravité et une valeur masquée.",
  repo: 'https://github.com/ridha-gn/azure-secret-detector',
  extraLinks: [["Vidéo de démonstration", 'https://youtu.be/4UJi7nMi3l8']],
};
