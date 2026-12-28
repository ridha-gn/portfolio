// Policy-as-Code service (final-year project), English. Facts come from the repository and its report.
const repo = 'https://github.com/ridha-gn/devsecops-policy-service';

export default {
  slug: 'policy-as-code',
  order: 2,
  title: 'Policy-as-Code service',
  kind: 'Bachelor\'s final-year project, 2026',
  tagline: 'One API that answers allow or block for infrastructure code.',
  description: 'Case study of a final-year project: a FastAPI service that checks Terraform, Dockerfiles and Kubernetes YAML against 103 security rules and answers allow or block, used from a Jenkins pipeline, a dashboard and a VS Code extension.',
  summary: 'My Bachelor\'s final-year project at ISITCOM. A FastAPI service reads Terraform, Dockerfiles and Kubernetes YAML, checks them against 103 security rules and answers allow or block. A Jenkins pipeline, a web dashboard and a VS Code extension all call the same API.',
  short: 'My Bachelor\'s final-year project. One API reads Terraform, Dockerfiles and Kubernetes YAML, checks them against 103 security rules and answers allow or block. Graded 18 out of 20.',
  cover: 'policy-01-dashboard-block',
  coverAlt: 'The dashboard of the service after scanning a Terraform sample: the answer is block, with the list of broken rules.',
  stack: 'Python, FastAPI, Jenkins, Prometheus, Grafana, Docker',
  repo,
  extraLinks: [['Demo video', 'https://youtu.be/fwBqOfDcpqw'], ['Report (PDF)', 'https://drive.google.com/file/d/1foDESusoE8_JonZbIaH2v2PpVMLBwajr/view']],
  facts: [
    ['Type', 'Bachelor\'s final-year project, done alone'],
    ['Where', 'ISITCOM, Hammam Sousse'],
    ['Date', 'February to June 2026'],
    ['Grade', '18 out of 20'],
    ['Service', 'Python, FastAPI, SQLite, Docker'],
    ['Around it', 'Jenkins, Prometheus, Grafana, a VS Code extension'],
    ['Status', 'A local demonstration. It was never deployed.'],
  ],
  links: [
    ['Code on GitHub', repo],
    ['Demo video', 'https://youtu.be/fwBqOfDcpqw'],
    ['Report (PDF)', 'https://drive.google.com/file/d/1foDESusoE8_JonZbIaH2v2PpVMLBwajr/view'],
  ],
  sections: [
    {
      id: 'problem',
      title: 'The problem',
      blocks: [
        { p: 'Mistakes in infrastructure code are small and expensive: a storage bucket left public, a security group open to the whole internet, a container that runs as root, a password written in a file. They reach production because the security review is done by hand, and late.' },
      ],
    },
    {
      id: 'objective',
      title: 'The objective',
      blocks: [
        { p: 'One service that any step of delivery can ask the same question: may this code be deployed? The answer is `ALLOW` or `BLOCK`, with the reason for each finding and a suggested fix.' },
        { p: 'The editor, the dashboard and the pipeline all call the same API, so a developer gets the same answer at each step.' },
      ],
    },
    {
      id: 'architecture',
      title: 'How it works',
      blocks: [
        { table: {
          head: ['Layer', 'What it does'],
          rows: [
            ['API', 'FastAPI routes to analyse code, fix it, read the scan history and export metrics'],
            ['Parsing', 'Terraform, Dockerfiles and Kubernetes YAML are read and turned into one common list of resources'],
            ['Policy engine', '103 rules, each a small Python class with a severity. The caller chooses the severity from which the answer becomes `BLOCK`'],
            ['History and reports', 'Every scan is stored in SQLite and counted for Prometheus; an HTML report shows the latest one'],
          ],
        } },
        { fig: 'policy-01-dashboard-block', alt: 'The dashboard of the policy engine after scanning a Terraform sample: a list of violations such as a public database and a public S3 bucket, and the verdict BLOCK.', cap: 'The dashboard after scanning a Terraform sample: 19 violations, verdict `BLOCK`. The keys in the sample are the public examples from the AWS documentation.' },
        { h: 'In the pipeline' },
        { p: 'A demo Jenkins pipeline sends a Terraform file to the service at each build. A `BLOCK` fails the Security Scan stage. The build and deploy stages after it are placeholders.' },
        { fig: 'policy-02-jenkins-blocked', alt: 'Jenkins stage view of a demo pipeline: the Security Scan stage is red in every build, and the Build and Deploy stages after it are marked failed.', cap: 'Jenkins, with insecure Terraform in the repository: every build stops at Security Scan.' },
        { h: 'In the editor' },
        { p: 'A small VS Code extension scans the open file and shows the findings where the code is written, before anything is committed.' },
        { fig: 'policy-03-vscode-violations', alt: 'VS Code showing a Terraform file and a notification from the extension: 19 violations found, BLOCK.', cap: 'The same file in VS Code: the extension reports 19 violations.' },
        { h: 'Measured' },
        { p: 'The service exports its own counters, and a Grafana dashboard shows how many scans were blocked or allowed, and which rules fire most.' },
        { fig: 'policy-04-grafana', alt: 'A Grafana dashboard with four numbers: 43 total scans, 30 deployments blocked, 13 allowed, and a block rate of 69.8 percent, above a chart of violations by rule.', cap: 'Grafana after the demonstration runs: 43 scans, 30 blocked, 13 allowed.' },
      ],
    },
    {
      id: 'built',
      title: 'What I built',
      blocks: [
        { ul: [
          '103 rules for AWS resources in Terraform, Dockerfile instructions and Kubernetes pods, from critical to low severity.',
          'Automatic fixes for 15 of the rules, with a diff of what changed in the dashboard.',
          'Login with hashed passwords and four roles, checked on every route that scans, fixes or reads data.',
          'A scan history, limited to their own scans for developers, an HTML report and Prometheus metrics.',
          'A container image that runs as a non-root user.',
        ] },
        { fig: 'policy-05-autofix-diff', alt: 'The dashboard after an automatic fix: seven fixes applied, shown as a diff where hard-coded keys become variables and a public bucket becomes private.', cap: 'Automatic fix on the same sample: seven changes, shown as a diff.' },
      ],
    },
    {
      id: 'limits',
      title: 'What it does not do',
      blocks: [
        { p: 'I read this project again with the eyes I have now. These are its limits.' },
        { ul: [
          'It only ever ran on my machine. There is no public deployment, and no pipeline on GitHub that runs its tests.',
          'Not all 103 rules are effective. Some never receive the data they need from the parser, so they cannot fire; a few fire on every container.',
          'Role checks came late. The tests, the extension, the pipeline examples and the Prometheus configuration were written before them and send no token, so they need an update to work against the current code.',
          'The automatic fix replaces text with patterns. It does not rewrite the file from its structure. In the current code, it fails on files with hard-coded keys or passwords.',
          'Most rules are about AWS. Only three look at Azure or Google Cloud.',
          'It ships with a default administrator account and a fallback signing key. Both must go before any real use.',
          'Line numbers in the findings are approximate.',
        ] },
        { h: 'What changed in SecureShip' },
        { p: 'In [SecureShip](/projects/secureship/) I took the other road: established scanners instead of my own rules, a pipeline that runs in public, and a link to the recorded run for each blocked change.' },
      ],
    },
  ],
};
