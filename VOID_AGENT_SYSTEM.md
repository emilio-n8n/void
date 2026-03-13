# Void Autonomous Agent Framework

This framework adds autonomous agent capabilities directly into Void. Inspired by OpenClaw, it allows the editor to not just assist with code, but to actively plan and execute tasks such as refactoring, adding features, and running tests.

## Features

- **Autonomous Loop**: Observe -> Plan -> Act -> Reflect cycle.
- **Persistent Memory**: Short-term session context and long-term project-wide memory.
- **Modular Skills**: Integrated tools for code editing, terminal commands, Git operations, and testing.
- **Dedicated UI**: A new "Agent" tab in the Void sidebar to control and monitor the agent's progress.

## How to Use

1. Open the Void sidebar (Ctrl+L).
2. Switch to the **Agent** tab.
3. Describe a task in natural language (e.g., "Implement a new feature in the math module and add unit tests for it").
4. Press the **Submit** button.
5. Watch the agent as it generates a plan and executes each step autonomously.
6. You can expand each step to see the thought process, tools used, and results.

## Configuration

The agent uses the same LLM configuration as the Void Chat. Ensure you have a powerful model selected (e.g., GPT-4o or Claude 3.5 Sonnet) for the best results in autonomous mode.

## Limitations

- The agent is currently limited to 15 iterations per task to prevent infinite loops.
- Git operations require a repository to be initialized.
- Test execution defaults to `npm test` but can be customized in the task description.

## Future Extensibility

New skills can be added by modifying the `ToolsService` and defining the corresponding tool in `prompts.ts`. The agent's reasoning can be further improved by integrating more advanced context gathering and reflection strategies.
