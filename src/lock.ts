import { DatabaseSync } from "node:sqlite";
import { join } from "node:path";

export async function locked(
  dir: string,
  task: () => Promise<void>,
): Promise<void> {
  const lock = new DatabaseSync(join(dir, "owner.sqlite"));
  try {
    lock.exec("BEGIN EXCLUSIVE");
    await task();
  } finally {
    lock.close();
  }
}
