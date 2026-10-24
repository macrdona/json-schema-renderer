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

3. Pull the sandbox branches
	- Run `git fetch sandbox-<sandbox-name>` on your host machine and explicitly merge or check out the agents branches.