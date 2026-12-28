// Weather microservices on Kubernetes, English. A row on the home page, with no case study page.
export default {
  slug: 'weather',
  order: 5,
  title: 'Two services on Kubernetes',
  kind: 'Practice project, 2025',
  summary: 'A FastAPI API and a Flask front end, each in a container, deployed with Kubernetes manifests: two replicas each with liveness and readiness probes, a Traefik ingress and TLS certificates from cert-manager. An early project, where I learned how the parts of a cluster fit together. The weather data is sample data.',
  short: 'An early practice project: an API and a web front end, two copies of each, with health probes, an ingress and TLS certificates. A Jenkins pipeline built the images and deployed them. The weather data is sample data.',
  stack: 'Docker, Kubernetes, Jenkins, Traefik, cert-manager, FastAPI, Flask',
  cover: 'weather-diagram',
  coverAlt: "Diagram: HTTPS traffic with a certificate from cert-manager reaches a Traefik ingress in Kubernetes, which sends it to two copies of the Flask front end and two copies of the FastAPI service.",
  repo: 'https://github.com/ridha-gn/weather-microservices-project',
};
