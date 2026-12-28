// Lab de sécurité cloud, français. Une vignette sur la page d'accueil, sans page d'étude de cas.
export default {
  slug: 'cloud-security-lab',
  order: 8,
  title: "Lab de sécurité cloud",
  kind: "Projet d'entraînement, octobre 2025",
  short: "Deux petites machines sur Azure : l'une scanne l'autre avec Nmap, et l'autre voit le scan arriver dans tshark. J'ai d'abord construit le lab à la main, puis avec Terraform.",
  stack: 'Azure, Terraform, Linux, Nmap, tshark',
  cover: 'cloud-lab-diagram',
  coverAlt: "Schéma : dans Azure, une machine attaquante avec Nmap envoie des paquets SYN à une machine de sécurité qui écoute avec tshark. Terraform crée les deux.",
  repo: 'https://github.com/ridha-gn/cloud-security-lab',
  extraLinks: [["Vidéo de démonstration", 'https://youtu.be/y_o1BtTfkjs']],
};
