import { getDbPool } from "@/lib/db";
import { isSafeToken } from "@/lib/identifiers";

const UNDEFINED_TABLE = "42P01";

/**
 * Opts out the owner of this token. The newsletter is retired, but links in e-mails
 * already sent must keep working for as long as the subscriber list exists.
 * Returns true if the address is opted out, false if the token matches nobody opted in.
 */
export async function unsubscribeByToken(token: string): Promise<boolean> {
    // A malformed token can't match (and a NUL byte would make Postgres throw a 500).
    if (!isSafeToken(token)) return false;
    try {
        const result = await getDbPool().query(
            `UPDATE email_preferences
        SET marketing_opt_in = false, updated_at = now()
      WHERE unsubscribe_token = $1 AND marketing_opt_in = true`,
            [token],
        );
        return (result.rowCount ?? 0) > 0;
    } catch (error) {
        // `news:delete-data` drops the whole list, so nobody is subscribed any more.
        if ((error as { code?: string }).code === UNDEFINED_TABLE) return true;
        throw error;
    }
}
