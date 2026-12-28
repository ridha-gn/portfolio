// Cloud security lab, English. A tile on the home page, with no case study page.
export default {
  slug: 'cloud-security-lab',
  order: 8,
  title: "Cloud security lab",
  kind: "Practice project, October 2025",
  short: "Two small machines on Azure: one scans the other with Nmap, and the other sees the scan arrive in tshark. I built the lab by hand first, then again with Terraform.",
  stack: 'Azure, Terraform, Linux, Nmap, tshark',
  cover: 'cloud-lab-diagram',
  coverAlt: "Diagram: in Azure, an attacker machine with Nmap sends SYN packets to a security machine that listens with tshark. Terraform creates both.",
  repo: 'https://github.com/ridha-gn/cloud-security-lab',
  extraLinks: [["Demo video", 'https://youtu.be/y_o1BtTfkjs']],
};
