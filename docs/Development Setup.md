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

3. Create branch to track sandbox branch
	- Run `git fetch sandbox-<sandbox-name>` to fetch sandbox avilable branches.
	- Run `git switch -c <local-branch> sandbox-<sandbox-name>/<sandbox-branch>` on your host machine, which creates a new branch tracking changes to the sandbox branch. When doing a `git pull` it should pull the changes of the sandbox branch. Check the upstream with `git branch -vv`.
	- To push to remote, run `git push origin <local-branch>`. Don’t use `-u`; it would change the upstream to origin, and git pull would stop pulling from the sandbox.

	> NOTE: The sandbox must be running for git fetch and git pull to work.