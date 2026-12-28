import type { SessionRecord } from "@cojacklabs/priozar-protocol";

import { commitsSince, contains, hasCommit, repositoryState } from "./git.js";

export interface CodeCheck {
  proceed: boolean;
  message: string;
}

const stop = (why: string): CodeCheck => ({
  proceed: false,
  message: `Stop and ask the person. ${why}`,
});

/** Compares this copy of the code with what a record was written against. */
export async function checkCode(
  root: string,
  record: SessionRecord,
): Promise<CodeCheck> {
  const state = await repositoryState(root);
  const saved = record.repositories[0];
  if (!state || !saved) return stop("The code cannot be compared.");
  const commit = saved.endCommit ?? saved.startCommit;
  // Only a full or shortened object name may reach git as a revision.
  if (!/^[0-9a-f]{7,64}$/.test(commit))
    return stop("The record names no readable commit.");
  if (!(await hasCommit(root, commit))) {
    return saved.pushed === true
      ? stop(
          `This copy is behind: it lacks commit ${commit}. Fetch and update first.`,
        )
      : stop(
          `Commit ${commit} was never pushed. Session ${record.session.id} (${record.session.agent}) holds it.`,
        );
  }
  const same = state.head === commit || state.head.startsWith(commit);
  if (!same && !(await contains(root, commit)))
    return stop(
      `This copy is behind or has diverged: it does not contain commit ${commit}.${state.dirty ? " It also has uncommitted changes." : ""}`,
    );
  if (state.dirty) return stop("This copy has uncommitted changes.");
  if (saved.branch && saved.branch !== state.branch)
    return stop(
      `The record is on branch ${saved.branch}, this copy is on branch ${state.branch ?? "(none)"}.`,
    );
  return {
    proceed: true,
    message: same
      ? "Continue. Same commit, nothing changed."
      : `Continue. Commits added since the record:\n${await commitsSince(root, commit)}`,
  };
}
