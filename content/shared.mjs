// Facts that are the same in every language: links, recorded results, image sizes.
const repo = 'https://github.com/ridha-gn/SecureShip';
const run = (id) => `${repo}/actions/runs/${id}`;

export default {
  secureship: {
    repo,
    live: 'https://secureship-7ttv.onrender.com/docs',
    release: `${repo}/releases/tag/v1.1.0`,
    video: 'https://youtu.be/JL_REOIKYbE',
    // The jobs of the pipeline, in the order they are drawn. `tool` is not translated.
    checks: [
      { id: 'tests', tool: 'Pytest, Ruff' },
      { id: 'sast', tool: 'Semgrep' },
      { id: 'secrets', tool: 'Gitleaks' },
      { id: 'iac', tool: 'Checkov' },
      { id: 'image', tool: 'Trivy, Syft' },
      { id: 'dast', tool: 'OWASP ZAP' },
    ],
    after: [
      { id: 'publish', tool: 'GHCR, Cosign' },
      { id: 'verify', tool: 'Cosign, attestations' },
      { id: 'deploy', tool: 'Render' },
    ],
    // What each job reported in the real run. Read from the GitHub API on 2026-12-25.
    //   pass / fail / skip: the job's own result
    //   later: the job did not exist yet when the run was recorded
    //   hand:  skipped in the run because deployment is started by hand
    scenarios: {
      secret: {
        pr: 1, prUrl: `${repo}/pull/1`, run: 9, runUrl: run('51664356957'), fixedRun: 15, fixedUrl: run('51665995017'),
        early: true,
        states: { tests: 'pass', sast: 'pass', secrets: 'fail', iac: 'pass', image: 'pass', dast: 'later', gate: 'fail', publish: 'skip', verify: 'later', deploy: 'skip' },
      },
      injection: {
        pr: 2, prUrl: `${repo}/pull/2`, run: 10, runUrl: run('51664362332'), fixedRun: 14, fixedUrl: run('51665975268'),
        early: true,
        states: { tests: 'fail', sast: 'fail', secrets: 'pass', iac: 'pass', image: 'pass', dast: 'later', gate: 'fail', publish: 'skip', verify: 'later', deploy: 'skip' },
      },
      bucket: {
        pr: 3, prUrl: `${repo}/pull/3`, run: 11, runUrl: run('51664370328'), fixedRun: 12, fixedUrl: run('51665813784'),
        early: true,
        states: { tests: 'pass', sast: 'pass', secrets: 'pass', iac: 'fail', image: 'pass', dast: 'later', gate: 'fail', publish: 'skip', verify: 'later', deploy: 'skip' },
      },
      xss: {
        pr: 8, prUrl: `${repo}/pull/8`, run: 27, runUrl: run('51804796668'), fixedRun: 29, fixedUrl: run('51805223675'),
        states: { tests: 'pass', sast: 'pass', secrets: 'pass', iac: 'pass', image: 'pass', dast: 'fail', gate: 'fail', publish: 'skip', verify: 'skip', deploy: 'skip' },
      },
      clean: {
        run: 31, runUrl: run('51806730762'),
        states: { tests: 'pass', sast: 'pass', secrets: 'pass', iac: 'pass', image: 'pass', dast: 'pass', gate: 'pass', publish: 'pass', verify: 'pass', deploy: 'hand' },
      },
    },
  },
  // Experience and wins: the links. The photos are listed with the texts, and their sizes in `images` below.
  experience: {
    ramsha: { site: 'https://ramsha.tn/' },
    lead: { site: 'https://interfaces-alpha-drab.vercel.app', film: 'https://www.linkedin.com/feed/update/urn:li:activity:7542715719369764866/' },
    win: { results: 'https://www.nuitdelinfo.com/archives/2025', site: 'https://nird-builder-qlsg4dzvh-ridhas-projects-77758623.vercel.app/' },
  },
  // Learning challenges. To update one, change `days` (and `read`, the day you counted).
  // Counted on LinkedIn: the number in the title of the last post of each challenge. AWS is Ridha's own count.
  challenges: {
    read: '2026-12-28',
    items: [
      { id: 'devops', icon: 'kubernetes', days: 81, of: 100, started: '2026-04-01', url: 'https://www.linkedin.com/feed/update/urn:li:activity:7445151185243815936/' },
      { id: 'devsecops', icon: 'tryhackme', days: 44, of: 100, started: '2026-10-05', url: 'https://www.linkedin.com/feed/update/urn:li:activity:7512806656670638084/' },
      { id: 'ebpf', icon: 'ebpf', days: 6, of: 100, started: '2026-12-11', url: 'https://www.linkedin.com/feed/update/urn:li:activity:7537242649691488256/' },
      { id: 'aws', icon: 'aws', days: 10, of: 100 },
    ],
  },
  // Course certificates, newest first. Names and dates as printed on each certificate.
  // KodeKloud ones use `id` (opens the course page); others carry their own `url`.
  certificates: [
    { name: 'DevSecOps Learning Path', img: 'certificate-devsecops-path', date: '2026-12-28', url: 'https://tryhackme.com/path/outline/devsecops' },
    { name: 'AZ900: Microsoft Azure Fundamentals', img: 'certificate-azure', date: '2025-08-28', id: '766eba73-ca64-4d5e-9a6d-fd135682f3f8' },
    { name: 'Learning Linux Basics Course & Labs', img: 'certificate-linux', date: '2025-07-22', id: '48dfe335-1fc3-49ca-b87c-7e235c4af254' },
    { name: 'Jenkins For Beginners', img: 'certificate-jenkins', date: '2025-07-16', id: '5885e0a4-3353-40bd-b129-427a7bf8fee7' },
    { name: 'Kubernetes for the Absolute Beginners - Hands-on Tutorial', img: 'certificate-kubernetes', date: '2025-04-18', id: 'bcfb8391-33e8-4773-9bd2-d70d376e4940' },
    { name: 'Docker Training Course for the Absolute Beginner', img: 'certificate-docker', date: '2025-04-15', id: 'fd41c720-3e90-4ebc-95d3-a9eab59b6eab' },
    { name: 'DevOps Pre-Requisite Course', img: 'certificate-devops', date: '2025-04-14', id: '26937b31-6104-4de1-b85f-077394abd382' },
  ],
  // Completed too, shown as links only.
  moreCertificates: [
    { name: 'Shell Scripts for Beginners', id: 'ae9f17a4-9285-407f-8977-983bdd5a0c33' },
    { name: 'Fundamentals of DevOps', id: '55448ac7-39f3-41ed-9e9c-f586773e1ac9' },
    { name: 'Python Basics', id: '73894fe4-2f41-4de9-920f-50dffb8355af' },
    { name: 'GIT for Beginners', id: 'ce0786a7-8165-451d-b7ac-7ef77bca0f28' },
  ],
  // Pixel sizes of the pictures in public/img, so pages can reserve their space.
  images: {
    'secureship-02-blocked-secret-gitleaks': [1400, 788],
    'secureship-03-blocked-injection-semgrep': [1400, 788],
    'secureship-04-blocked-public-bucket-checkov': [1400, 788],
    'secureship-08-artifacts-and-sbom': [1200, 718],
    'secureship-09-live-api-docs': [1400, 788],
    'secureship-11-blocked-xss-zap': [1400, 788],
    'policy-01-dashboard-block': [1200, 661],
    'policy-02-jenkins-blocked': [1200, 748],
    'policy-03-vscode-violations': [1200, 756],
    'policy-04-grafana': [1200, 619],
    'policy-05-autofix-diff': [1200, 661],
    'nuit-museum': [1400, 788],
    'weather-diagram': [1400, 788],
    'securebank-before-after': [1400, 788],
    'securebank-before-after-fr': [1400, 788],
    'cloud-lab-diagram': [1400, 788],
    'secret-detector-app': [1400, 788],
    'storage-scanner-app': [880, 495],
    'fastapi-jenkins': [880, 495],
    'nuit-2025-night': [800, 600],
    'ramsha-badge': [864, 900],
    'ramsha-site-en': [1400, 700],
    'ramsha-site-fr': [1400, 700],
    'nuit-2025-team': [810, 540],
  },
  // The logo of each tool, a file in public/img/tools. Names are written as in the `stack` line of a project.
  logos: {
    'GitHub Actions': 'githubactions', Docker: 'docker', Python: 'python', FastAPI: 'fastapi', Flask: 'flask',
    Terraform: 'terraform', Kubernetes: 'kubernetes', Jenkins: 'jenkins', Prometheus: 'prometheus', Grafana: 'grafana',
    Semgrep: 'semgrep', Gitleaks: 'gitleaks', Checkov: 'checkov', Trivy: 'trivy', Syft: 'syft', 'OWASP ZAP': 'zap', Cosign: 'cosign',
    'Next.js': 'nextjs', TypeScript: 'typescript', Postgres: 'postgres', Vercel: 'vercel', Azure: 'azure', Linux: 'linux', Traefik: 'traefik', 'cert-manager': 'certmanager',
  },
};
