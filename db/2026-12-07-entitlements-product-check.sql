-- NOT APPLIED. Prepared 7 Dec 2026 on branch feat/flight-deck. Apply by hand,
-- after reading it, BEFORE The Flight Deck goes on sale.
--
-- Why: the live public.entitlements table (project ugwqewrilflqymnpnxxg) has
--   entitlements_product_check
--     CHECK (product = ANY (ARRAY['self_paced','cohort','workshop','bundle']))
-- read from the live database on 7 Dec 2026. The Stripe webhook writes
-- 'flight-deck' for The Flight Deck (and 'kids-junior' / 'kids-senior' /
-- 'kids-all' for the kids tracks). Every one of those inserts is rejected by
-- this constraint, the webhook logs it as non-fatal, and the buyer ends up
-- with a login and no access.
--
-- This only WIDENS the allowed list. Every existing row (one self_paced row
-- on 7 Dec 2026) already satisfies it, so nothing existing changes.
--
-- Rollback: re-run the original definition (shown above). It will fail if
-- any flight-deck or kids rows exist by then, which is the correct warning.

begin;

alter table public.entitlements drop constraint entitlements_product_check;

alter table public.entitlements add constraint entitlements_product_check
  check (product = any (array[
    'self_paced', 'cohort', 'workshop', 'bundle',
    'kids-junior', 'kids-senior', 'kids-all',
    'flight-deck'
  ]));

commit;
