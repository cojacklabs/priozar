---
"@cojacklabs/priozar": patch
---

Fix saving project state on Windows: the state backup was flushed through a
read-only handle, which Windows refuses, so a change to existing state failed.
