# Development Setup Guide

The following guide provides information on how to setup development environment.

## User Environment Setup

#### 1. Install Node

- Source: https://nodejs.org/en/download

```bash
# Download and install nvm:
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.4/install.sh | bash
# Download and install Node.js:
nvm install 24
# Verify the Node.js version:
node -v # Should print "v24.16.0".
# Verify npm version:
npm -v # Should print "11.13.0".
```

#### 2. Install Angular CLI

```bash
npm install -g @angular/cli
```

## Agent Environment Setup

#### 1. Go to repository root

First step is to go to the root of the repository to create the sandbox from

## 2. Create Sandbox

> Installing and creating docker sandbox is a prerequisite

```bash
./scripts/agent-setup.sh
```

## Connect Cursor through SSH

1. Connect agent to sandbox 
	- Select `Connect via SSH` and type sandbox name (ex.. `<sandboxname>.sbx`)

2. Ask the agent to access the repository
	- The cloned repository is available in the same directory as host's directory.

3. Create a branch that tracks the sandbox branch
	1. Fetch the sandbox’s branches `git fetch sandbox-<sandbox-name>`
	2. Create a local branch that tracks the sandbox branch:
		- `git switch -c <local-branch> --track sandbox-<sandbox-name>/<sandbox-branch>`
		> Running git pull on this branch now pulls the agent’s latest changes. Check the upstream with `git branch -vv`.
	3. Push to your remote `git push origin <local-branch>`
		> Don’t use -u; it would change the upstream to origin, and git pull would stop pulling from the sandbox.

	> The sandbox must be running for git fetch and git pull to work.

4. Handle rebase to remote branch
	1. From local:
		- Rebase branch `git rebase main`
		- Force push the changes `git push -f origin <local-branch>`
	2. From sandbox:
		- Fetch local branch changes `git fetch /run/sandbox/source <local-branch>`
		- Reset branch `git reset --hard FETCH_HEAD`
	3. From local:
		- Fetch sandbox changes `git fetch sandbox-<sandbox-name>`

## Accessing the Demo App from a Sandbox

When the Angular demo is served inside a sandbox, publish the port from the host:

```bash
sbx ports <sandbox-name> --publish 4200:4200/tcp
```

Start the demo in the sandbox (bind all interfaces and allow non-local Host headers):

```bash
cd src
npm run start -- --host 0.0.0.0 --port 4200 --allowed-hosts true
```

### Localhost vs 127.0.0.1

Port publishing is **IPv4 only** by default (`tcp4`). Cursor’s internal browser often resolves `localhost` to IPv6 (`::1`), which does not reach the published port.

Use the IPv4 loopback address instead:

```text
http://127.0.0.1:4200/
```

`http://localhost:4200/` may fail in the internal browser even when the same app loads in an external browser.
