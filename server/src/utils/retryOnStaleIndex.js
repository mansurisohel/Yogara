/**
 * Runs `create()`. If MongoDB reports a duplicate key (E11000), asks `repair()` to drop stale
 * unique indexes and retries ONCE.
 *
 * - Returns/throws exactly what `create()` does when there is no duplicate-key error.
 * - If `repair()` found nothing to fix, the duplicate is genuine and the ORIGINAL error is thrown:
 *   the failure is never swallowed or disguised.
 * - At most one retry, so a persistent conflict can't loop.
 *
 * @param {() => Promise<any>} create
 * @param {() => Promise<string[]>} repair  resolves to the list of indexes it dropped
 * @param {(msg: string) => void} [log]
 */
export async function createWithIndexRepair(create, repair, log = () => {}) {
  try {
    return await create();
  } catch (err) {
    if (err?.code !== 11000) throw err;
    log(`Duplicate key (${err.message}). Repairing stale unique indexes and retrying once.`);
    const dropped = await repair();
    if (!dropped?.length) throw err;
    return create();
  }
}
