# Checkpoint 2: navigation, management and settings

The sidebar contains Dashboard, Trades, Analytics and AI Coach. Journals and personal settings are reached from the selector and profile menu, without extra sidebar destinations. Header language/theme controls and saved preferences remain available, including mobile.

Current routes: /dashboard (performance overview), /trades (records/entry), /analytics (detailed analysis), /coach, /journals (existing card management), /journals/:id/settings, /settings (personal preferences/security/provider configuration). Journal.jsx reuses existing financial components; no chart calculations or styling were redesigned.

JournalProvider owns URL scope. ?journal=all sets activeJournal to null; a numeric ID resolves only that journal. The URL wins over the user-keyed local preference. Unknown IDs show unavailable rather than another journal. The selector stays on the functional page; journal settings changes its explicit ID when selecting another journal and returns to management for All. Browser back/forward and refresh use the URL directly. Query helpers centralize links and legacy redirects.

All-journal aggregation is not implemented. Dashboard, Trades and Analytics show an explicit unavailable state, and Coach requires an individual journal. No hidden single-journal requests are made under All. Creating/importing requires selecting a journal; no arbitrary destination is chosen. Creation from the selector opens the newly created journal.

Management keeps the existing card identity and supports create/open, rename via the shared configuration dialog, settings, archive/restore and confirmed deletion. Active and archived tabs remain accessible. Active journal counts omit archived records; explicitly opened archived journals carry a warning and retain historical access. Existing metadata reconciliation and recovery copies remain intact. Missing capital is omitted on creation; the backend retains its established defaults.

Personal settings show profile information and existing preferences, language/appearance, timezone, security/session controls and AI provider/model configuration. Journal settings contains general/financial fields, the existing fields view and MT5 import. Fields can still be customized inside trade entry. No empty future-feature interfaces were added.

Compatibility: /journal/:id?tab=overview|trades|analytics|breakdown|settings|custom-fields redirects to its matching destination with the same ID. Breakdown and custom-fields subviews use ?view=. Older /workspace/:id and /workspace/:id/hub also redirect. Existing scoped API endpoints remain unchanged.

Backend migration 0018 adds is_archived (default false, indexed), exposed as a writable boolean through existing journal CRUD. Apply the additive backend migration before enabling archive actions. Old clients may ignore this response property. There is no archive endpoint or destructive data migration. Reversing the migration removes archive flags, so prefer code rollback retaining the additive schema; history/configuration are unaffected.

Shared future aggregation contracts and integrity rules live in backend docs/GLOBAL_JOURNAL_SCOPE_CONTRACT.md. Checkpoint 3 must extend existing hooks/services with per-journal classification, ownership and source/type/currency eligibility, rather than averaging journal statistics or downloading all history.
