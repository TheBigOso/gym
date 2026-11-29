# Pushing a batch: the bundle flow

The cloud sandbox has no GitHub credentials. Every push goes through Ryan's Windows PC, where `git` and `gh` are signed in. The repo lives at `C:\Users\ryanr\OneDrive\Documents\gym`, and bundles are dropped in its `visual-catalog\` folder.

Nothing is pushed until Ryan approves: show the file list, the diff of shared files and the review media, then ask with an Approve button.

## 1. Sync the sandbox with main (Windows to sandbox)

On Windows (Desktop Commander, PowerShell), bundle only what the sandbox lacks:

```
cd C:\Users\ryanr\OneDrive\Documents\gym
git fetch -q origin
git bundle create visual-catalog\main.bundle origin/main ^<last main commit the sandbox has>
```

Stage the bundle into the sandbox (device_stage_files), then:

```
git -C /home/claude/gym fetch <staged path>/main.bundle origin/main:refs/remotes/win/main -f
```

Check that `git rev-parse win/main^{tree}` matches what you expect before building on it.

## 2. Build one squashed commit (sandbox)

```
T=$(git rev-parse <integration-branch>^{tree})
C=$(git commit-tree $T -p win/main -F msg.txt)
git branch -f batch-9 $C
git bundle create batch9.bundle win/main..batch-9
```

The commit message ends with the two attribution lines (Co-Authored-By and Claude-Session).

## 3. Hand the bundle to Windows

`device_commit_files` with a container `stagedPath` is often rejected. The route that works: SendUserFile the bundle first, then device_commit_files with the returned `fileUuid` and the device path `...\gym\visual-catalog\batch9.bundle`. Same for the PR body (`pr9.md`).

## 4. Push, PR, wait, merge (Windows)

```
git fetch -q visual-catalog\batch9.bundle batch-9:refs/heads/batch-9
git push -u origin batch-9
gh pr create --base main --head batch-9 --title "..." --body-file visual-catalog\pr9.md
gh pr checks <n>            # poll; CI takes a while
gh pr merge <n> --squash --delete-branch
```

A follow-up commit on the same branch: bundle `batch-9~1..batch-9` (or `old..new`), fetch it with `-f` into the same branch name, push.

PowerShell prints git's progress on stderr as a red "NativeCommandError". That is noise when the next line says the push or fetch worked.

## 5. After the merge

Sync main back to the sandbox (step 1). A squash merge keeps the tree, so the next batch's integration branch can be built on the new main directly.
