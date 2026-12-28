// CI/CD pour un service FastAPI, français. Une vignette sur la page d'accueil, sans page d'étude de cas.
export default {
  slug: 'fastapi-ci-cd',
  order: 9,
  title: "CI/CD pour un service FastAPI",
  kind: "Projet d'entraînement, octobre 2025",
  short: "Une petite API de tâches qui m'a servi à apprendre la CI/CD. Jenkins prépare l'environnement, lance les tests et appelle les principaux endpoints. Le dépôt contient aussi un Dockerfile, des workflows GitHub Actions et des manifestes Kubernetes.",
  stack: 'Jenkins, FastAPI, Docker, Kubernetes',
  cover: 'fastapi-jenkins',
  coverAlt: "La page Jenkins du pipeline : toutes les étapes du dernier build sont vertes.",
  repo: 'https://github.com/ridha-gn/fastapi-cicd-project',
};
