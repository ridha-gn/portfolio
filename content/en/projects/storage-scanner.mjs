// Azure storage scanner, English. A tile on the home page, with no case study page.
export default {
  slug: 'storage-scanner',
  order: 7,
  title: "Azure storage scanner",
  kind: "Practice project, October 2025",
  short: "A web page that reads the storage accounts of my Azure subscription and marks the ones that allow public access or plain HTTP. In the demo, the insecure accounts and the fix button are simulated: it does not change Azure.",
  stack: 'Python, Flask, Azure',
  cover: 'storage-scanner-app',
  coverAlt: "The scanner after reading the Azure subscription: one storage account found, marked as secure.",
  repo: 'https://github.com/ridha-gn/azure-storage-security-scanner',
  extraLinks: [["Demo video", 'https://youtu.be/ic6CjzUQe8o']],
};
