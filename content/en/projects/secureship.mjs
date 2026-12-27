// SecureShip case study, English. Every fact here comes from the repository and its recorded runs.
// Blocks: { p } paragraph, { ul } list, { h } small heading, { table }, { fig } picture from public/img,
//         { replay } the pipeline drawing with its recorded runs, { code } a command, { links } evidence links.
const repo = 'https://github.com/ridha-gn/SecureShip';
const run = (id) => `${repo}/actions/runs/${id}`;

export default {
  slug: 'secureship',
  order: 1,
  featured: true,
  title: 'SecureShip',
  tagline: 'A CI/CD pipeline that refuses to ship insecure code.',
  description: 'Case study of SecureShip: a security-gated CI/CD pipeline with six required checks, one gate, signed images, an SBOM and build provenance, tested with four deliberate vulnerabilities.',
  summary: 'A small FastAPI service sits behind six security checks and one gate. If a single check fails, nothing is published. I tested it with four insecure changes, and all four were blocked.',
  stack: 'GitHub Actions, Docker, Python, FastAPI, Terraform, Semgrep, Gitleaks, Checkov, Trivy, Syft, OWASP ZAP, Cosign',
  facts: [
    ['Type', 'Personal project'],
    ['Date', 'December 2026'],
    ['Platform', 'GitHub Actions, GitHub Container Registry, Render'],
    ['Application', 'Python 3.14, FastAPI, Docker'],
    ['Security tools', 'Semgrep, Gitleaks, Checkov, Trivy, Syft, OWASP ZAP, Cosign'],
    ['How it was built', 'With Claude Code as an AI pair programmer. GitHub lists it as co-author of the commits.'],
  ],
  links: [
    ['Code on GitHub', repo],
    ['Live API', 'https://secureship-7ttv.onrender.com/docs'],
    ['Release 1.1.0', `${repo}/releases/tag/v1.1.0`],
    ['Demo video, 4 min 35 s', `${repo}/releases/download/v1.1.0/secureship-demo.mp4`],
  ],
  liveNote: 'The live API runs on a free plan that sleeps when idle. The first request can take about a minute.',
  sections: [
    {
      id: 'problem',
      title: 'The problem',
      blocks: [
        { p: 'Security checks that run after deployment, or that only write a report nobody has to read, do not stop insecure software from shipping. Five kinds of mistake I wanted to stop:' },
        { table: {
          head: ['Mistake', 'Example', 'Caught here by'],
          rows: [
            ['Vulnerable code', 'User input passed to a shell', 'Semgrep'],
            ['Leaked credentials', 'An API key committed to Git', 'Gitleaks'],
            ['Insecure infrastructure', 'A storage bucket opened to the public', 'Checkov'],
            ['Vulnerable dependencies', 'A base image with a known CVE', 'Trivy'],
            ['Flaws visible only at runtime', 'Unescaped input returned to a browser', 'OWASP ZAP'],
          ],
        } },
      ],
    },
    {
      id: 'objective',
      title: 'The objective',
      blocks: [
        { p: 'Put a check for each of those mistakes in front of the release, and make the release impossible to reach when any check fails. Not a dashboard and not a warning: a closed gate.' },
        { ul: [
          'One verdict. Six jobs feed a single `Security Gate` job, and branch protection requires that one job, for administrators too.',
          'Blocked by construction. Publishing depends on the gate and runs only on `main`. An image that fails a check never reaches the registry.',
          'Evidence over claims. Each blocked change on this page links to its real run.',
        ] },
      ],
    },
    {
      id: 'architecture',
      title: 'How it fits together',
      blocks: [
        { p: 'This is the pipeline as five real runs left it.' },
        { replay: true, cap: 'Each state was read from the recorded run on GitHub. Deployment never runs here, because it is still started by hand.' },
        { p: 'Five checks start in parallel on every push to `main` and on every pull request to `main`. The attack with OWASP ZAP starts as soon as the image is built, because it attacks that exact image. The gate waits for all six, including the ones that fail, so every run ends with one table that says what passed and what blocked the release.' },
        { p: 'After the gate, the image that was scanned is published to GitHub Container Registry, then signed and verified by digest. It is never rebuilt. A separate job verifies the signature. The automatic deploy job, not switched on yet, depends on it.' },
        { table: {
          head: ['Check', 'Tool', 'What blocks the release'],
          rows: [
            ['Tests and lint', 'Pytest, Ruff', 'A test fails, coverage is under 90%, or lint fails'],
            ['Static analysis', 'Semgrep', 'Any finding of severity `ERROR` or `WARNING`'],
            ['Secret detection', 'Gitleaks', 'Any secret in the history of the change'],
            ['Infrastructure as code', 'Checkov', 'Any failed check, or invalid Terraform'],
            ['Image scan', 'Trivy', 'Any `HIGH` or `CRITICAL` vulnerability that has a fix'],
            ['Attack on the running app', 'OWASP ZAP', 'An alert of medium risk or higher, or the scan did not reach the API'],
          ],
        } },
        { h: 'The application' },
        { p: 'The application is small on purpose: a FastAPI service that records security findings. Anyone can read. Writing needs an API key, and if no key is configured the write endpoints are disabled, not left open. Its `/info` endpoint reports the commit the running image was built from.' },
        { fig: 'secureship-09-live-api-docs', alt: 'The interactive API documentation of the deployed SecureShip service, listing the system and findings endpoints.', cap: 'The deployed service. The pipeline is the point; the application is what it protects.' },
      ],
    },
    {
      id: 'attacks',
      title: 'Four attacks, four blocked pull requests',
      blocks: [
        { p: 'A gate that has never closed proves nothing. So I opened four pull requests, each with a real vulnerability. The insecure code was written for the test and was never merged or deployed, and the leaked key is a random string that belongs to no service.' },
        { h: 'A leaked API key' },
        { p: 'A payment client with the key written in the source. Gitleaks failed, the gate closed, and nothing was published. The report names the file and the line and redacts the key. The fix reads the key from the environment and removes the commit from the branch history.' },
        { fig: 'secureship-02-blocked-secret-gitleaks', alt: 'GitHub Actions run 9: secret detection with Gitleaks failed, the Security Gate failed, publishing and deployment were skipped.', cap: 'Run 9. Gitleaks fails, the gate fails, and the two jobs after it are skipped.' },
        { links: [['Pull request 1', `${repo}/pull/1`], ['Blocked run', run('51664356957')], ['Passing run after the fix', run('51665995017')]] },
        { h: 'A command injection' },
        { p: 'An endpoint passed the caller\'s input straight into a shell command. Semgrep flagged it, and so did Ruff in the test job: two independent tools caught the same mistake. The fix removes the shell call and accepts only a valid public address.' },
        { fig: 'secureship-03-blocked-injection-semgrep', alt: 'GitHub Actions run 10: tests and lint failed, static analysis with Semgrep failed, the Security Gate failed.', cap: 'Run 10. Semgrep and the linter both fail.' },
        { links: [['Pull request 2', `${repo}/pull/2`], ['Blocked run', run('51664362332')], ['Passing run after the fix', run('51665975268')]] },
        { h: 'A public storage bucket' },
        { p: 'Terraform that switched off the four public-access protections of an S3 bucket. Five Checkov checks failed. The fix grants access to named partner accounts instead; that version passed and was merged. The Terraform is an example: it is scanned and validated, never applied, so no bucket exists.' },
        { fig: 'secureship-04-blocked-public-bucket-checkov', alt: 'GitHub Actions run 11: infrastructure scanning with Checkov failed and the Security Gate failed.', cap: 'Run 11. Checkov fails, the gate fails.' },
        { links: [['Pull request 3', `${repo}/pull/3`], ['Blocked run', run('51664370328')], ['Passing run after the fix', run('51665813784')]] },
        { h: 'Cross-site scripting (XSS)' },
        { p: 'A search page returned the visitor\'s text as HTML. The tests passed, the linter passed, Semgrep passed. Only OWASP ZAP, which attacks the running application, reported reflected cross-site scripting at high risk. The fix returns JSON, so a browser never treats the text as markup.' },
        { fig: 'secureship-11-blocked-xss-zap', alt: 'GitHub Actions run 27: every static check passed, the dynamic test with OWASP ZAP failed, the Security Gate failed, and publishing, verification and deployment were skipped.', cap: 'Run 27. Five green checks, and one red: the attack on the running app.' },
        { links: [['Pull request 8', `${repo}/pull/8`], ['Blocked run', run('51804796668')], ['Passing run after the fix', run('51805223675')]] },
      ],
    },
    {
      id: 'lessons',
      title: 'What went wrong, and what I learned',
      blocks: [
        { p: 'The useful part of this project was not the green runs. It was finding out that a check can pass, or fail, for the wrong reason.' },
        { ul: [
          'The gate closed for the wrong reason. The first cross-site scripting run was blocked, but by a weak security header, not by the flaw itself: the default API scan policy of ZAP leaves out the cross-site scripting rule. I turned on the full rule set ([pull request 9](https://github.com/ridha-gn/SecureShip/pull/9)), and the next run of the test reported the flaw itself.',
          'ZAP was hardly testing anything. Its first scans sent invalid requests, so the write endpoints answered with errors and were never really tested. The scan now sends valid examples with real IDs, and the build fails unless a `POST`, a `PATCH` and a `DELETE` succeeded.',
          'A scanner skipped a file without saying so. Checkov does not know the `attestations` permission of GitHub and silently skips a workflow that uses it. The pipeline now scans its own copy with that line commented out.',
          'The documentation said more than the pipeline did. An early README described automatic deployment as working. It had never run, so I corrected the text ([pull request 12](https://github.com/ridha-gn/SecureShip/pull/12)).',
        ] },
        { p: 'The lesson I keep: a green check means nothing if the check did not run. The same is true of a sentence in a README.' },
      ],
    },
    {
      id: 'supply-chain',
      title: 'Signed, with proof of origin',
      blocks: [
        { p: 'Passing the gate is not the end. Each published image is signed with Cosign in keyless mode: Sigstore issues a certificate that is valid for minutes and tied to this workflow, so there is no private key to store, leak or rotate. The image also carries a CycloneDX SBOM made with Syft and its build provenance, both as signed attestations.' },
        { p: 'Anyone can check where an image came from with one command. I tested the check in both directions.' },
        { code: 'gh attestation verify oci://ghcr.io/ridha-gn/secureship:<commit> \\\n  --repo ridha-gn/SecureShip \\\n  --signer-workflow ridha-gn/SecureShip/.github/workflows/pipeline.yml' },
        { ul: [
          'The signed image of release 1.1.0 is accepted.',
          'An older image, published before signing existed, is rejected: no attestation is found.',
          'The signed image, checked against a different commit, is rejected.',
        ] },
        { fig: 'secureship-08-artifacts-and-sbom', alt: 'The artifacts kept by a pipeline run: the Checkov, Gitleaks, Semgrep and Trivy reports, the test reports, the scanned image and the SBOM in CycloneDX format.', cap: 'Each run keeps its scan reports and SBOM for 90 days.' },
        { p: 'A second workflow repeats the signature check and the Trivy scan on the image that is live. Its first run failed for a real reason: the live image had been published before signing existed, so the scan rejected it and opened an issue by itself. After I deployed a signed image, the scan passed. It is scheduled for every Monday; the first runs were started by hand.' },
      ],
    },
    {
      id: 'details',
      title: 'Decisions that are easy to miss',
      blocks: [
        { ul: [
          'Every GitHub Action is pinned to a commit SHA, tools are pinned to a version, and each job gets only the permissions it needs.',
          'The container uses an Alpine base image pinned by digest, dependencies verified by hash, a non-root user and a health check.',
          'The Semgrep, Trivy and ZAP thresholds are variables at the top of the workflow, and each exception is written next to the code with its reason.',
          'Custom Semgrep rules have their own tests, in addition to the community rule packs.',
          'The 48 tests cover all of the application code. The pipeline fails below 90%.',
        ] },
      ],
    },
    {
      id: 'limits',
      title: 'What it does not do',
      blocks: [
        { p: 'This is a demonstration, and I would rather list its limits myself.' },
        { ul: [
          'Deployment is started by hand. The automatic deploy job is written, but it has never run, so I do not claim that it works.',
          'The host does not verify signatures. The pipeline and the weekly scan do, but Render would run an unsigned image.',
          'The Terraform is scanned, never applied. No AWS resources exist, so real cloud posture is not tested.',
          'Nothing watches the container after it starts. There is no runtime protection.',
          'Authentication is one shared API key, with no users, roles or rate limiting.',
          'Scanners find known patterns. They do not prove that no vulnerability exists.',
        ] },
        { h: 'Next steps' },
        { ul: [
          'Switch on the automatic deployment and verify it end to end.',
          'Run on Kubernetes with an admission policy that rejects unsigned images.',
          'Generate provenance in an isolated, reusable workflow (SLSA Build Level 3).',
          'Add runtime detection, which is what I am studying now.',
        ] },
      ],
    },
  ],
};
