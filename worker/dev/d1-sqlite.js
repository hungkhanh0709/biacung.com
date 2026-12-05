// A small stand-in for Cloudflare D1 built on node:sqlite, for tests and the local dev server.
// It covers only what the vote Worker uses: prepare().bind().first()/all()/run() and batch().
import { DatabaseSync } from "node:sqlite";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const MIGRATIONS_DIR = fileURLToPath(new URL("../migrations/", import.meta.url));

// Run every migration in file-name order, like `wrangler d1 migrations apply`.
// The SQL uses IF NOT EXISTS, so running it again on an existing file is safe.
function runMigrations(db) {
  readdirSync(MIGRATIONS_DIR)
    .filter((name) => name.endsWith(".sql"))
    .sort()
    .forEach((name) => db.exec(readFileSync(`${MIGRATIONS_DIR}${name}`, "utf8")));
}

function plain(row) {
  return row ? { ...row } : null;
}

export function createSqliteD1(filename = ":memory:") {
  const db = new DatabaseSync(filename);
  runMigrations(db);

  class Statement {
    constructor(sql, params = []) {
      this.sql = sql;
      this.params = params;
    }

    bind(...params) {
      return new Statement(this.sql, params);
    }

    runSync() {
      const info = db.prepare(this.sql).run(...this.params);
      return { success: true, meta: { changes: Number(info.changes) } };
    }

    async first(column) {
      const row = plain(db.prepare(this.sql).get(...this.params));
      return column ? row?.[column] ?? null : row;
    }

    async all() {
      return { success: true, results: db.prepare(this.sql).all(...this.params).map(plain) };
    }

    async run() {
      return this.runSync();
    }
  }

  return {
    prepare(sql) {
      return new Statement(sql);
    },
    // D1 runs a batch as one transaction; do the same here.
    async batch(statements) {
      db.exec("BEGIN");
      try {
        const results = statements.map((statement) => statement.runSync());
        db.exec("COMMIT");
        return results;
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
    },
    close() {
      db.close();
    }
  };
}
