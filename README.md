# Recap

A plugin for [Orca](https://github.com/stablyai/orca) that makes Claude end its replies in the chat with a short recap:
where the work stands and what comes next.

[Español](README.es.md)

> **Beta.** It is young. [Report a problem](https://github.com/mfjramirezf/orca-recap/issues/new?template=problem.yml).

![A chat reply that ends in a recap](media/cover.png)

- **Three levels**: one sentence, two sentences, or a few bullets with the goal, what is done and what is pending.
- **One button in the status bar**: a click changes the level (`Rec.p` short, `Recap` normal, `Recaap` detailed), a
  double-click turns it on or off, even in the middle of a chat. Off until you turn it on.
- **Only when it helps**: replies that used tools or moved a task forward carry it. A direct answer, or
  one whose exact format you set, does not.
- **In your language**: the recap follows the conversation; the button comes in the 11 languages of Orca.

## Install

1. In Orca, open Settings → Plugins, find **Recap** and install it. Or run `orca plugin install mfjramirezf/orca-recap`.
2. Double-click **Recap** in the status bar.

It applies from your next message. Only chats that were already open when you installed Recap may have to be reopened.

It needs [Node.js](https://nodejs.org) 18 or later and works with Claude chats on this computer (not over SSH or in WSL).
The button uses your computer's language; choose another in the plugin's settings.

## What it does on your computer

- **Claude**: Orca plugins cannot talk to Claude, so installing Recap adds a small Claude Code plugin in
  `~/.claude/skills/orca-recap`. It stays silent until you turn the recap on. Your Claude settings are not touched. Recap manages that folder: edits made
  there are overwritten. On each message in an Orca chat, that plugin
  tells Claude that you want the recap and how long.
- **Tokens**: that note and the lines Claude adds to its replies use tokens. Turned off, it uses none, except for one line telling the chats that had it.
- **Data**: the switch, the level and which chats have the recap (their ID, for a month) live in `~/.orca-recap`. The plugin sends nothing anywhere.
- **Access**: `settings:own`, to keep your choices.

## Remove

Uninstall it from Orca. Its Claude Code plugin notices on your next message in an Orca
chat and deletes itself. If you installed it from a local folder that stays on disk, delete `~/.claude/skills/orca-recap`
yourself.

## If the recap does not appear

- The chat was already open when you installed Recap: reopen it.
- The reply was a direct answer, without tools: those carry no recap.
- Hooks are disabled (`disableAllHooks`) or restricted by your organization: Recap cannot work around that.
- You use a custom `CLAUDE_CONFIG_DIR` outside Orca's own profiles: copy `~/.claude/skills/orca-recap` to its `skills` folder.
  Copy it again after each update.

## Development

TypeScript with no build step. `npm install`, `orca plugin types .`, then `npm run typecheck`, `orca plugin test .`
and `orca plugin validate .`. `src/claude.ts` is shared with [Hilo](https://github.com/mfjramirezf/orca-hilo), and
`src/locale.ts` with Hilo and [Loose Ends](https://github.com/mfjramirezf/orca-loose-ends): a change goes in all of them.

Texts are in `src/messages.ts`. Corrections from native speakers are very welcome.

## Credits

[MIT](LICENSE).
