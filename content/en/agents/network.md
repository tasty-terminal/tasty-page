<!-- source-hash: 0aaab4f6e125 -->
# Distribute tasks across computers

A Tasty network lets you submit a task on your laptop and run it on a desktop with the build tools installed. This feature is available from Tasty 0.18.0. You configure the network through the CLI only.

- The **master** (`master`) sets up the network and assigns tasks. It can also run tasks itself.
- A **hub** (`hub`) connects computers on its own list and forwards requests and results.
- A **leaf** handles incoming requests. This is the default role. A leaf does not connect to other computers on its own.

## Recommended workflow

Set up the network in advance and use the master as your command center for AI agents. Start the runner on the master, then launch an AI agent there and tell it what to do. When the agent creates and submits tasks to Tasty, the master assigns each task to a computer that meets its requirements.

From another computer, [attach to the master remotely](../remote/attach.md) to keep working in the same workspace.

## Use one computer

Set its role to master. No separate network configuration is necessary. Then skip to [Submit a task](#submit-a-task).

```sh
tasty tool network role master
```

## Connect two computers

### 1. Register the remote computer

Run Tasty 0.18.0 or later on both computers. Check that you can SSH from the laptop to the desktop, then [save a remote profile](../remote/attach.md) of type `tasty-attach`. This example uses `desk-ssh` for the profile name and `desk` for the name on the machine list.

Register the desktop on the laptop. Check the list too, since Tasty will try to connect to every remote computer on it during setup.

```sh
tasty tool machine add desk --profile desk-ssh
tasty tool machine list
```

### 2. Assign roles

Run this on the desktop.

```sh
tasty tool network role leaf
```

Set the laptop's role to master.

```sh
tasty tool network role master
```

### 3. Configure and verify the network

Run these commands on the laptop to configure the network and inspect the saved result.

```sh
tasty tool network configure
tasty tool network show
```

For `desk`, check that `role` is `leaf` and `state` is `connected`. On the desktop, use the following command to check the master's device ID. It returns `null` if the desktop belongs to no network.

```sh
tasty tool network membership
```

### Connect through a hub

If only the desktop can reach a third computer, register that computer on the desktop as in step 1. Make the desktop a hub with the following command, then repeat step 3 on the laptop.

```sh
tasty tool network role hub
```

## Submit a task

On the master, start the runner and submit a task that prints the computer's name. This example assumes that `hostname` is available on each computer.

```sh
tasty agent task-run --action start
tasty agent task-create --name where --command '{"kind":"run","command":["hostname"]}'
tasty agent task-list --json
```

Find the new `where` entry in `tasks`. Check `state.kind` for its status and `placed_on.machine` for the computer that took the task. Compare `placed_on.device_id` with the device ID in the configuration result. If the task is still unassigned, check the list again.

### Choose a computer by label

On the desktop, check the current labels and add `build`. The `set` command replaces the entire list. Include any labels you want to keep after `build`, separated by spaces.

```sh
tasty tool network labels
tasty tool network labels set build
```

On the master, refresh the labels and submit the task. If only the desktop has `build`, only the desktop can run this task. Repeat `--label` to require all the labels you specify.

```sh
tasty tool network labels refresh
tasty agent task-create --name where-build --label build --command '{"kind":"run","command":["hostname"]}'
tasty agent task-list --json
```

### Run only on the submitting computer

For tasks that use files available only on this computer, add `--local`. You cannot combine it with `--label`. To run an entire [workflow](tasks.md) here, set `"local": true` at the top level of its definition.

```sh
tasty agent task-run --action start
tasty agent task-create --name here --local --command '{"kind":"run","command":["hostname"]}'
```

### Submit from a hub or leaf

Without `local`, the master picks up the submission and chooses where to run it. If the submitting computer belongs to no network, Tasty warns you and holds the submission until the computer joins one.

On the submitting computer, list the submissions and request a result. Replace `3` with `handed_over.seq` from the submission response.

```sh
tasty tool network handed-over
tasty tool network handed-over 3
```

## Shut down or remove a computer

**Before shutting down, decline new work or leave the network.**

- **To finish current tasks first**, run this command on the computer. It stays on the network and continues the work it has already accepted. Shut down when that work finishes.

```sh
tasty tool network decline-new on
```

Tasty accepts new work again on startup. To resume without restarting, run this command.

```sh
tasty tool network decline-new off
```

- **To stop current work and leave**, run this command on the hub or leaf. A hub also asks the computers below it to disconnect.

```sh
tasty tool network membership leave
```

If the computer simply shuts down, the master waits for it to return. Tasty then tries to resume the original work. A disconnect triggers a fresh start on another computer only when the computer explicitly leaves the network. If it shuts down before the master learns it has left, the master may wait until it comes back.

**If Tasty shuts down on the computer running a task, an active `run` command may execute again.** Make it safe to run twice. For example, check a file for existing lines and append only those that are missing.

## Troubleshooting

On the master, inspect the current configuration and the last failed attempt.

```sh
tasty tool network show
tasty tool network show --failed
```

On the affected computer, check its role, membership, list of rejected masters, whether it accepts new work and what it still needs to send.

```sh
tasty tool network role
tasty tool network membership
tasty tool network reject list
tasty tool network decline-new
tasty tool network pending
```

- **Connection failed.** Check that Tasty is running on the target and that the computer directly above it lists the correct `tasty-attach` profile for SSH. Configure the network again on the master.
- **The computer refuses to join.** For `rejected`, look for the master's device ID on the reject list. For `other_network`, the computer already belongs to another network. If it is still a member but takes no new work, check `decline-new`.
- **No computer matches the labels.** If no connected computer has all the required labels, Tasty rejects the submission or fails the task. Check spelling, refresh the labels on the master and submit again.
- **Waiting for a result.** Check `pending` for the submission. A query by sequence number shows the last reply in `answer`. If `question.expected_at_ms` appears, query the same number again after that estimated time. The reply may arrive later.
