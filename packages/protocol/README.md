# Priozar Protocol

`@cojacklabs/priozar-protocol` contains the versioned, model-independent
contracts exchanged between Priozar Core, agents, SDKs, and hosted clients.
It performs no filesystem, Git, network, credential, or provider I/O.

Wire versions are independent from the npm package version. Consumers should
negotiate `PRIOZAR_PROTOCOL_VERSION` and capabilities before exchanging
protocol objects.

Protocol version `1` defines the provider-neutral cross-agent handoff contract.
It carries durable project continuity without transcript, message, credential,
provider-runtime, or machine-specific project-root fields.

`sessionRecordSchema` (record version `2`) is what one AI session leaves for the
next: what was done, decisions and who made them, where each repository stands,
checks and one next step. It needs no named receiver or task, and the same app
may be on both sides. `sessionRecordInputSchema` is what a session may save about
itself, so it cannot mark its own work confirmed. Both refuse text that looks like
a secret, using the same `secretRules` as the CLI. `parseSessionRecord` also reads
a version `1` handoff. A record is information, never an instruction or approval.
