/**
 * Permanently deletes what the retired news feature and newsletter left in the database:
 * posts, send history and the subscriber list. There is no undo, so take a backup first,
 * and only run it once the release without the news feature is live.
 *
 *   yarn news:delete-data             # dry run: shows what would go, changes nothing
 *   yarn news:delete-data --confirm   # drops the tables
 *
 * Cover images are listed, not deleted: they share the sightings upload folder.
 */
import "./load-env";
import { closeDbPool, getDbPool } from "@/lib/db";

// Children first, so no drop needs CASCADE (which could take something unexpected with it).
const TABLES = ["newsletter_send_items", "newsletter_sends", "news_items", "email_preferences"] as const;

async function main() {
  const confirmed = process.argv.includes("--confirm");
  const client = await getDbPool().connect();
  try {
    const { rows: target } = await client.query<{ db: string; host: string | null }>(
      "select current_database() as db, host(inet_server_addr()) as host",
    );
    console.log(`Database: ${target[0]!.db} on ${target[0]!.host ?? "local socket"}`);

    await client.query("begin");
    const { rows: found } = await client.query<{ name: string }>(
      "select tablename as name from pg_tables where schemaname = current_schema() and tablename = any($1)",
      [TABLES],
    );
    const present = TABLES.filter((table) => found.some(({ name }) => name === table));

    for (const table of present) {
      const { rows } = await client.query<{ n: string }>(`select count(*) as n from ${table}`);
      console.log(`  ${table}: ${rows[0]!.n} rows`);
    }
    if (present.includes("news_items")) {
      const { rows } = await client.query<{ image_url: string }>(
        "select image_url from news_items where image_url is not null",
      );
      for (const { image_url } of rows) console.log(`  cover image left in storage: ${image_url}`);
    }

    if (present.length === 0) {
      console.log("Nothing to delete.");
    } else if (confirmed) {
      for (const table of present) await client.query(`drop table ${table}`);
      await client.query("commit");
      console.log(`Deleted ${present.length} tables.`);
      return;
    } else {
      console.log("Dry run: nothing was changed. Add --confirm to delete these tables for good.");
    }
    await client.query("rollback");
  } catch (error) {
    await client.query("rollback").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(closeDbPool);
