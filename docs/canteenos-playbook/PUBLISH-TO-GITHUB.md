# GitHub repository and publishing

The private repository has been created under the Playlikemen organization:

- Repository: https://github.com/Playlikemen/canteenos-platform-playbook
- Owner: `Playlikemen`
- Name: `canteenos-platform-playbook`
- Default branch: `main`
- Visibility: private

The initial documentation package is published through the connected GitHub/Composio integration. To continue working locally, clone the repository, extract or copy the package into the clone, and push normal commits.

## Local workflow

```bash
gh auth login
git clone https://github.com/Playlikemen/canteenos-platform-playbook.git
cd canteenos-platform-playbook
```

For a separate local copy of this package, run:

```bash
chmod +x scripts/create-and-push.sh
./scripts/create-and-push.sh
```

The script requires GitHub CLI authentication and refuses to overwrite an unrelated `origin` remote. It pushes to the already-created repository; it does not create repositories or force-push.

## Repository policy

- Keep the default branch `main` stable.
- Use conventional commit messages.
- Never commit credentials, customer data, vendor bank details or production exports.
- Document material product and architecture decisions in `docs/decisions/`.
- Treat all pricing, market sizing and financial examples as hypotheses until validated.
