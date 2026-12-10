/**
 * Leads scoring at least this much are listed as targets. A score this high means the
 * site is broken, or has one serious problem (not built for phones, Flash, no https)
 * plus another. Lower-scoring sites don't need much work, so they're kept out of the way.
 */
export const MIN_LEAD_SCORE = 40;
