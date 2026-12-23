import { join } from "node:path";
import {
  mkdirSync,
  writeFileSync,
  readFileSync,
  existsSync,
  renameSync,
  appendFileSync,
  truncateSync,
} from "node:fs";

class Store {
  readonly dir: string;
  private recovered = false;

  constructor(dir: string) {
    this.dir = dir;
    mkdirSync(dir, { recursive: true });
  }

  private path(name: string): string {
    if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(name)) {
      throw new Error("Invalid artifact name");
    }
    return join(this.dir, name);
  }

  read<T>(name: string): T | undefined {
    const filePath = this.path(name);
    if (!existsSync(filePath)) return undefined;
    return JSON.parse(readFileSync(filePath, "utf8")) as T;
  }

  write(name: string, value: unknown): void {
    const filePath = this.path(name);
    const tempFile = filePath + ".tmp";
    writeFileSync(tempFile, JSON.stringify(value, null, 2), { flush: true });
    renameSync(tempFile, filePath);
  }

  event(kind: string, detail: Record<string, unknown> = {}): void {
    const timestamp = new Date().toISOString();
    const record = {
      ...detail,
      pid: process.pid,
      kind,
      at: timestamp,
    };

    const eventsFile = join(this.dir, "events.jsonl");
    if (!this.recovered) {
      this.recoverTornLine(eventsFile);
      this.recovered = true;
    }
    const line = JSON.stringify(record) + "\n";
    appendFileSync(eventsFile, line, { flush: true });
    process.stdout.write(line);
  }

  private recoverTornLine(eventsFile: string): void {
    if (!existsSync(eventsFile)) return;
    const bytes = readFileSync(eventsFile);
    const start = bytes.lastIndexOf(10) + 1;
    if (start === bytes.length) return;
    try {
      JSON.parse(bytes.subarray(start).toString("utf8"));
    } catch {
      truncateSync(eventsFile, start);
      return;
    }
    appendFileSync(eventsFile, "\n", { flush: true });
  }

  async once<T>(name: string, work: () => Promise<T>): Promise<T> {
    const cacheFile = name + ".json";
    const result = this.read<T>(cacheFile);
    if (result !== undefined) {
      this.event("reuse", { name });
      return result;
    }
    this.event("start", { name });
    try {
      const completed = await work();
      this.write(cacheFile, completed);
      this.event("done", { name });
      return completed;
    } catch (error) {
      this.event("error", { name, error: String(error) });
      throw error;
    }
  }
}

export { Store };
