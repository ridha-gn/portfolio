// Secret leak detector, English. A tile on the home page, with no case study page.
export default {
  slug: 'secret-detector',
  order: 6,
  title: "Secret leak detector",
  kind: "Practice project, November 2025",
  short: "A small web tool that reads a file and points at the secrets left in it: AWS and Azure keys, passwords, private keys and tokens. It hides the value it found, so the report leaks nothing.",
  stack: 'Python, FastAPI, Docker',
  cover: 'secret-detector-app',
  coverAlt: "The result of a scan of the demo file: five findings, among them an AWS key and a password, each with its severity and a masked value.",
  repo: 'https://github.com/ridha-gn/azure-secret-detector',
  extraLinks: [["Demo video", 'https://youtu.be/4UJi7nMi3l8']],
};
