// Facts that are the same in every language: links, recorded results, image sizes.
const repo = 'https://github.com/ridha-gn/SecureShip';
const run = (id) => `${repo}/actions/runs/${id}`;

export default {
  secureship: {
    repo,
    live: 'https://secureship-7ttv.onrender.com/docs',
    release: `${repo}/releases/tag/v1.1.0`,
    video: `${repo}/releases/download/v1.1.0/secureship-demo.mp4`,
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
  },
  // The logo of each tool, a file in public/img/tools. Names are written as in the `stack` line of a project.
  logos: {
    'GitHub Actions': 'githubactions', Docker: 'docker', Python: 'python', FastAPI: 'fastapi', Flask: 'flask',
    Terraform: 'terraform', Kubernetes: 'kubernetes', Jenkins: 'jenkins', Prometheus: 'prometheus', Grafana: 'grafana',
    Semgrep: 'semgrep', Gitleaks: 'gitleaks', Checkov: 'checkov', Trivy: 'trivy', Syft: 'syft', 'OWASP ZAP': 'zap', Cosign: 'cosign',
    'Next.js': 'nextjs', TypeScript: 'typescript', Postgres: 'postgres', Vercel: 'vercel', Traefik: 'traefik', 'cert-manager': 'certmanager',
  },
};
