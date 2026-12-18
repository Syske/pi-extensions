# pi-ask-user

Lightweight `ask_user` tool for [Pi](https://pi.dev) — ask the user one or more structured multiple-choice questions, one at a time, with optional free-text answers.

## What It Does

- Registers an `ask_user` tool callable by the LLM
- Accepts one or more questions; they are shown **one at a time** in order
- Each question displays its options plus an auto-appended `Type something...` option that opens a free-text input dialog
- Cancelling (Esc) stops the remaining questions and reports partial results
- Works in TUI and RPC modes; returns a clear error in non-interactive (print/JSON) modes
- Uses `executionMode: "sequential"` to avoid stacking dialogs from parallel tool calls

## Installation

```bash
ln -sf "$PWD/pi-ask-user" ~/.pi/agent/extensions/pi-ask-user
```

Or copy `index.ts` to `~/.pi/agent/extensions/ask-user.ts`.

Restart Pi or run `/reload`.

## Tool: `ask_user`

### Parameters

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `questions` | `Array<{ question, options }>` | yes | One or more questions, asked one at a time in order |
| `questions[].question` | `string` | yes | The question text to show the user |
| `questions[].options` | `string[]` | yes | At least one answer option |

### Example

```json
{
  "questions": [
    { "question": "Pick a database", "options": ["PostgreSQL", "MySQL", "SQLite"] },
    { "question": "Deploy target?", "options": ["staging", "production"] }
  ]
}
```

### Result

The tool returns readable lines and structured `details`:

```json
{
  "results": [
    {
      "question": "Pick a database",
      "options": ["PostgreSQL", "MySQL", "SQLite"],
      "answer": "PostgreSQL",
      "wasCustom": false,
      "cancelled": false
    },
    {
      "question": "Deploy target?",
      "options": ["staging", "production"],
      "answer": "my custom answer",
      "wasCustom": true,
      "cancelled": false
    }
  ],
  "cancelled": false
}
```

When the user cancels, `answer` is `null`, `cancelled` is `true`, and no further questions are shown.
