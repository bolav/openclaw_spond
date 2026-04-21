---
name: spond
description: Interact with Spond — list groups, events, members; send messages; manage event attendance.
homepage: https://spond.com
metadata: { "openclaw": { "emoji": "⚽", "requires": { "bins": ["node"], "env": ["SPOND_USERNAME", "SPOND_PASSWORD"] }, "primaryEnv": "SPOND_USERNAME" } }
---

# Spond Skill

This skill lets you interact with the Spond team management platform.
Use the CLI tool at `{baseDir}/spond-tool.mjs` to run Spond operations.

## Prerequisites

Install dependencies before first use:

```bash
cd {baseDir} && npm install
```

## Available Commands

Run commands with:

```bash
node {baseDir}/spond-tool.mjs <command> [options]
```

### Groups

- **List all groups**: `node {baseDir}/spond-tool.mjs groups`
- **Get a specific group**: `node {baseDir}/spond-tool.mjs group --uid <group_uid>`

### Events

- **List events**: `node {baseDir}/spond-tool.mjs events [--group <group_uid>] [--max <number>] [--min-start <ISO date>] [--max-start <ISO date>] [--include-scheduled]`
- **Get a specific event**: `node {baseDir}/spond-tool.mjs event --uid <event_uid>`
- **Update an event**: `node {baseDir}/spond-tool.mjs update-event --uid <event_uid> --updates '<JSON>'`

### People

- **Get a person**: `node {baseDir}/spond-tool.mjs person --user <user_id>`

### Messages

- **List messages**: `node {baseDir}/spond-tool.mjs messages`
- **Send a message**: `node {baseDir}/spond-tool.mjs send-message --text "Hello" [--user <user_id> --group <group_uid>] [--chat-id <chat_id>]`

### Attendance

- **Change response**: `node {baseDir}/spond-tool.mjs change-response --uid <event_uid> --user <user_id> --payload '<JSON>'`

## Environment Variables

- `SPOND_USERNAME` — Your Spond login email (required).
- `SPOND_PASSWORD` — Your Spond login password (required).

## Notes

- All date parameters use ISO 8601 format (e.g. `2025-04-01T00:00:00Z`).
- The `--updates` and `--payload` flags accept JSON strings.
- Group and event UIDs are returned by the list commands.
