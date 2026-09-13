#!/usr/bin/env node

import { Spond } from "spond-api";
import { parseArgs } from "node:util";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

function credentialsFromOpenClawConfig() {
  const configPath =
    process.env.OPENCLAW_CONFIG_PATH ||
    join(homedir(), ".openclaw", "openclaw.json");

  try {
    if (!existsSync(configPath)) return {};
    return JSON.parse(readFileSync(configPath, "utf8"))?.skills?.entries?.spond
      ?.env || {};
  } catch {
    return {};
  }
}

const configured = credentialsFromOpenClawConfig();
const username = process.env.SPOND_USERNAME || configured.SPOND_USERNAME;
const password = process.env.SPOND_PASSWORD || configured.SPOND_PASSWORD;

if (!username || !password) {
  console.error(
    "Error: SPOND_USERNAME and SPOND_PASSWORD environment variables are required."
  );
  process.exit(1);
}

const spond = new Spond(username, password);

const command = process.argv[2];

if (!command) {
  console.error(
    "Usage: spond-tool.mjs <command> [options]\n\nCommands:\n  groups            List all groups\n  group             Get a specific group (--uid)\n  events            List events (--group, --max, --min-start, --max-start, --include-scheduled)\n  event             Get a specific event (--uid)\n  update-event      Update an event (--uid, --updates)\n  person            Get a person (--user)\n  messages          List messages\n  posts             List wall posts (--type, --max)\n  send-message      Send a message (--text, --user, --group, --chat-id)\n  change-response   Change event response (--uid, --user, --payload)"
  );
  process.exit(1);
}

const args = process.argv.slice(3);

function parseOptions(argDefs) {
  const { values } = parseArgs({
    args,
    options: argDefs,
    strict: false,
  });
  return values;
}

function output(data) {
  console.log(JSON.stringify(data, null, 2));
}

function parseDate(value, flag) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`Error: ${flag} must be a valid ISO 8601 date`);
  }
  return date;
}

try {
  switch (command) {
    case "groups": {
      const groups = await spond.getGroups();
      output(groups);
      break;
    }

    case "group": {
      const opts = parseOptions({
        uid: { type: "string" },
      });
      if (!opts.uid) {
        console.error("Error: --uid is required");
        process.exit(1);
      }
      const group = await spond.getGroup({ uid: opts.uid });
      output(group);
      break;
    }

    case "events": {
      const opts = parseOptions({
        group: { type: "string" },
        subgroup: { type: "string" },
        max: { type: "string" },
        "min-start": { type: "string" },
        "max-start": { type: "string" },
        "min-end": { type: "string" },
        "max-end": { type: "string" },
        "include-scheduled": { type: "boolean" },
      });
      const params = {};
      if (opts.group) params.groupId = opts.group;
      if (opts.subgroup) params.subgroupId = opts.subgroup;
      if (opts.max) {
        params.maxEvents = parseInt(opts.max, 10);
        if (!Number.isInteger(params.maxEvents) || params.maxEvents < 1) {
          throw new Error("Error: --max must be a positive integer");
        }
      }
      // spond-api calls .toISOString() on these values, so CLI strings must
      // be converted before being passed to the library.
      if (opts["min-start"]) params.minStart = parseDate(opts["min-start"], "--min-start");
      if (opts["max-start"]) params.maxStart = parseDate(opts["max-start"], "--max-start");
      if (opts["min-end"]) params.minEnd = parseDate(opts["min-end"], "--min-end");
      if (opts["max-end"]) params.maxEnd = parseDate(opts["max-end"], "--max-end");
      if (opts["include-scheduled"]) params.includeScheduled = true;
      const events = await spond.getEvents(params);
      output(events);
      break;
    }

    case "event": {
      const opts = parseOptions({
        uid: { type: "string" },
      });
      if (!opts.uid) {
        console.error("Error: --uid is required");
        process.exit(1);
      }
      const event = await spond.getEvent({ uid: opts.uid });
      output(event);
      break;
    }

    case "update-event": {
      const opts = parseOptions({
        uid: { type: "string" },
        updates: { type: "string" },
      });
      if (!opts.uid || !opts.updates) {
        console.error("Error: --uid and --updates are required");
        process.exit(1);
      }
      const updates = JSON.parse(opts.updates);
      const updated = await spond.updateEvent({
        uid: opts.uid,
        updates,
      });
      output(updated);
      break;
    }

    case "person": {
      const opts = parseOptions({
        user: { type: "string" },
      });
      if (!opts.user) {
        console.error("Error: --user is required");
        process.exit(1);
      }
      const person = await spond.getPerson({ user: opts.user });
      output(person);
      break;
    }

    case "messages": {
      const messages = await spond.getMessages();
      output(messages);
      break;
    }

    case "posts": {
      const opts = parseOptions({
        type: { type: "string" },
        max: { type: "string" },
        "include-comments": { type: "boolean" },
        "include-read-status": { type: "boolean" },
        "include-seen-count": { type: "boolean" },
      });
      const params = {};
      if (opts.type) params.type = opts.type;
      if (opts.max) {
        params.max = parseInt(opts.max, 10);
        if (!Number.isInteger(params.max) || params.max < 1) {
          throw new Error("Error: --max must be a positive integer");
        }
      }
      if (opts["include-comments"]) params.includeComments = true;
      if (opts["include-read-status"]) params.includeReadStatus = true;
      if (opts["include-seen-count"]) params.includeSeenCount = true;
      const posts = await spond.getPosts(params);
      output(posts);
      break;
    }

    case "send-message": {
      const opts = parseOptions({
        text: { type: "string" },
        user: { type: "string" },
        group: { type: "string" },
        "chat-id": { type: "string" },
      });
      if (!opts.text) {
        console.error("Error: --text is required");
        process.exit(1);
      }
      const params = { text: opts.text };
      if (opts.user) params.user = opts.user;
      if (opts.group) params.groupUid = opts.group;
      if (opts["chat-id"]) params.chatId = opts["chat-id"];
      const result = await spond.sendMessage(params);
      output(result);
      break;
    }

    case "change-response": {
      const opts = parseOptions({
        uid: { type: "string" },
        user: { type: "string" },
        payload: { type: "string" },
      });
      if (!opts.uid || !opts.user || !opts.payload) {
        console.error("Error: --uid, --user, and --payload are required");
        process.exit(1);
      }
      const payload = JSON.parse(opts.payload);
      const result = await spond.changeResponse({
        uid: opts.uid,
        user: opts.user,
        payload,
      });
      output(result);
      break;
    }

    default:
      console.error(`Unknown command: ${command}`);
      process.exit(1);
  }
} catch (err) {
  console.error(`Error: ${err.message}`);
  process.exit(1);
}
