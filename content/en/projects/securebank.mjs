// SecureBank, English. A tile on the home page, with no case study page. The repository was still empty on 2026-12-27: add `repo` here once the code is pushed.
export default {
  slug: 'securebank',
  order: 3,
  wide: 'drawing',
  title: "SecureBank: a demo bank, attacked and fixed",
  kind: "DevSecOps lab, December 2026",
  short: "A small demo bank with real holes: the password travels in clear text, and an SQL injection logs in as admin. A Jenkins pipeline with Gitleaks, Bandit, Semgrep, Trivy and OWASP ZAP stops the vulnerable code. After the fix the login is encrypted, and the same attack gets a 403 from the ModSecurity firewall.",
  stack: 'Jenkins, Docker, Gitleaks, Bandit, Semgrep, Trivy, OWASP ZAP, ModSecurity, Wireshark',
  cover: 'securebank-before-after',
  coverAlt: "Before the pipeline, the password was readable over HTTP and an SQL injection logged in as admin. After it, the login is encrypted over HTTPS and the same injection gets a 403 from the firewall.",
  extraLinks: [["Demo video, 4 minutes", 'https://youtu.be/4Nibhd0qVJc']],
};
