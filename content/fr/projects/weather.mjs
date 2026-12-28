// Microservices météo sur Kubernetes, français. Une ligne sur la page d'accueil, sans page d'étude de cas.
export default {
  slug: 'weather',
  order: 5,
  title: 'Deux services sur Kubernetes',
  kind: "Projet d'entraînement, 2025",
  summary: "Une API FastAPI et un front-end Flask, chacun dans un conteneur, déployés avec des manifestes Kubernetes : deux réplicas chacun, avec des sondes liveness et readiness, un ingress Traefik et des certificats TLS fournis par cert-manager. Un projet de mes débuts, où j'ai appris comment les éléments d'un cluster s'assemblent. Les données météo sont des données d'exemple.",
  short: "Un de mes premiers projets d'entraînement : une API et une interface web, deux copies de chacune, avec des sondes de santé, un ingress et des certificats TLS. Un pipeline Jenkins construisait les images et les déployait. Les données météo sont des exemples.",
  stack: 'Docker, Kubernetes, Jenkins, Traefik, cert-manager, FastAPI, Flask',
  cover: 'weather-diagram',
  coverAlt: "Schéma : le trafic HTTPS, avec un certificat de cert-manager, arrive sur un ingress Traefik dans Kubernetes, qui l'envoie vers deux copies de l'interface Flask et deux copies du service FastAPI.",
  repo: 'https://github.com/ridha-gn/weather-microservices-project',
};
