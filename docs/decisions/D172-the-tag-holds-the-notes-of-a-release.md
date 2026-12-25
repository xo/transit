# D172. The tag holds the notes of a release

Status: Decided, amends D149.

The workflow `Release` made the GitHub release of a tag with only the link to
the changes, and a maintainer copied the notes to the page by hand. The
releases v0.14.0 and v0.14.1 were published with no notes for this reason. The
maintainer decided on 2026-12-25 that a workflow drafts and publishes the
notes, and that nobody copies them by hand.

1. The root tag of a release, such as `v0.2.0`, is an annotated tag. Its
   message is the notes of the release in Markdown. The tags of the other
   modules have no message.
2. The workflow `Release` reads the notes before it builds. When a new release
   has a tag with no message, the workflow stops with an error.
3. The workflow makes the release as a draft with the notes and the link to
   the changes, attaches the archives, and then publishes it.
4. When the release exists, the workflow keeps its notes. So a maintainer can
   run the workflow again for a tag, also for a tag from before this decision.
