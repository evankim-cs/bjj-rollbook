# Future architecture

## Private training data

The current React features use typed journal records and persist through a small browser storage module. Introduce an async repository interface at that boundary for listing, creating, updating, and deleting records. Keep the scoring functions independent of storage and reuse the current versioned backup format for local-to-cloud migration.

With Supabase Auth, use normalized Postgres tables for sessions, rounds, partners, and techniques. Keep the existing record UUIDs and timestamps, add a required owner ID, and use server-controlled revision numbers for synchronization. Use owner-scoped foreign keys so a round cannot reference a session or partner belonging to another account. Keep the recorded partner snapshot on the round. RLS policies should require the authenticated user to own each personal row on reads, writes, and deletes. Verify those policies with cross-user integration tests and keep service-role credentials out of the frontend.

Make cloud migration an explicit action after sign-in. Offer a preview of record counts and retain a local backup. Assign writes stable IDs for idempotent retry, track server revisions and deletion tombstones, and prompt before overwriting conflicting edits. Keep offline cached data scoped to the signed-in account and define explicit behavior on sign-out for locally cached data and unsynced changes.

## Private clubs and attendance

Model clubs and memberships separately from personal records. Club membership stores a role such as member, coach, or admin and an active status. Use a club schedule template for recurring classes in the club’s time zone, plus individual class occurrences for exceptions and cancellations. Store RSVPs and attendance in separate tables with one entry per occurrence and member.

Members can read class occurrences for their own club, manage their own RSVP, and see their own attendance. Coaches can confirm attendance and correct check-ins for their own club. Admins can manage scheduling and membership. Enforce those scopes with RLS and transactional constraints, and audit attendance changes and role assignments. Attendance analytics should count confirmed check-ins, with cancellations and excused absences treated according to documented club policy.

Store eligibility rules, including the minimum attendance period and count, as club configuration. Calculate stripe eligibility from confirmed attendance and qualified class types. Leave the promotion decision and its history with an authorized coach.

Joining EGB or another club grants access to the appropriate club records only. Club roles confer no access to training journals, round notes, partner profiles, or personal technique analytics. If a member links a journal entry to a club class, keep the link on the member’s private record and grant no reverse access.
