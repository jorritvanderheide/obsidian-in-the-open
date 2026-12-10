# Changelog

What changed in each release of In the Open, newest first. What counts as
breaking is in [Compatibility](docs/compatibility.md).

## Unreleased

- The list of lost citations before you publish no longer lists a link to a
  note you haven't written yet, like `[[Situated knowledge]]`, since no
  citation key has a space in it.
- Several bibliographies, and CSL JSON. Put each file on a line of its own
  under **Bibliography**, like your own library and a lab's group library,
  and a link to a key in any of them is published as a citation. A CSL JSON
  `.json`, as Zotero exports it, works as well as a `.bib`. Before, a link
  to a paper in a CSL JSON file was published as plain text. The settings tab
  now says when a file is of a kind In the Open can't read keys from.
- **Choose a citation style** under **Citation style** lists the styles
  Zotero has installed by the names Zotero shows, like "American
  Psychological Association 7th edition", and fills in the setting for you.
- The settings say when Paper Trail, Due Credit or Take the Floor uses
  another bibliography, citation style, papers folder, citation key property
  or pandoc, and a **Copy from …** button takes over its values. To do this,
  In the Open reads their settings when Obsidian starts and after you change
  one of its own.

## 1.7.1

- A `%%comment%%` stays out of a post in more kinds of note. A line
  of ```` ``` ```` indented four spaces opened a code block that ran to the
  end of the note, so every comment after it was kept. Code blocks are now
  found the way Obsidian and CommonMark find them, in quotes and lists too.
- A note with a very long line of list markers, or a very deep list, no
  longer holds up a post for seconds or minutes.
- The README and SECURITY.md now say that In the Open reads the images in the
  note you publish, from wherever their path points. They already said the
  images are uploaded.
- They also said the built-in pandoc can't see anything on your disk outside
  the folders In the Open gives it. Node, which runs it inside Obsidian,
  doesn't guarantee that, so they now say what In the Open gives it and that
  Node doesn't enforce the limit.

## 1.7.0

- In the Open asks an installed pandoc its version before it runs it. Pandoc
  3.0 to 3.6.3 turns some citations into plain text without saying so,
  such as a key with a colon or a link to a heading, and Ubuntu 24.04 and
  Debian 13 install a pandoc in that range. In the Open now says so once a
  session, and still publishes. A pandoc older than 3.0 can't read a note at
  all, and the message now says which version is needed.
- A backslash before a space goes to pandoc as you wrote it again, as before
  1.5.1, and pandoc reads it as a space that doesn't break. 1.5.1 kept it as
  a backslash, but that also doubled backslashes in a link's words, in
  indented code and in raw HTML. Write `\\` for a backslash before a space.
- A Markdown link to a note without `.md`, `[Smith](smith-2017)`, is a
  citation, a link to a post or its words, as Obsidian reads it, and so is
  one with a title or with brackets in its words. A link after an escaped
  backslash is read too, and one in a table row without a leading `|` no
  longer splits its cell.
- Math is found as pandoc finds it. A link next to a price, like `\$5`, is
  read, math no longer runs past a blank line, and the list of what your site
  won't show no longer takes a price for math.
- The list before publishing reads your bibliography's keys exactly as
  publishing does, so it no longer misses or adds the odd citation.

## 1.6.0

- The first time you send a note, In the Open lists what in it your site won't
  show as Obsidian does, before it sends: callouts, math, Mermaid diagrams,
  embedded notes, plugin blocks and links to a heading in the note itself, and
  on a site that takes Markdown, highlights and image widths.
- Math is published as you wrote it, as code. On a site that takes Markdown
  it had dollar signs around it, and on one that takes HTML it was spelled
  out in letters and signs as far as they went.
- [What happens to your note](README.md#61-what-happens-to-your-note) says
  what becomes of tasks, math, Mermaid diagrams and links within the note,
  and where a site that takes Markdown and one that takes HTML differ: a
  highlight and an image's width go along only in HTML.

## 1.5.1

- A Markdown link is read as a link to a note only when it points at one, a
  `.md` file. 1.5.0 also listed links to web pages, folders and PDFs before
  publishing. A Markdown link in a table no longer splits its cell, a path with
  parentheses is read whole, and an image inside a link, a footnote and math
  are left alone.
- A backslash before a space is published as written, so a quote ending in
  `C:\temp\` keeps its last backslash.
- The list before publishing reads a `]` in a link's words.
- The temporary folders publishing uses are called `obsidian-citation-core-…`.

## 1.5.0

- A backslash in a note is published as it shows in Obsidian, so a Windows
  path or code in a quote comes out whole. Pandoc read `\word` as a LaTeX
  command and left it out.
- A citation key with a slash in it, like `[[jones/2019]]`, is published as a
  citation. It used to go out as plain text without a warning.
- A bibliography entry with its key on the line after the brace is read. Since
  1.4.0, citing it in a sentence went out as plain text.
- A Markdown link to a note, like `[Smith](smith-2017.md)`, which Obsidian
  writes with "Use [[Wikilinks]]" turned off, works like a wikilink: a link to
  a paper note is a citation, and a link to a note you've published links to
  its post.
- The warnings in the settings are worded as Due Credit's: "There's no file
  at …, so publishing stops", and "citation style" under **Citation style**.

## 1.4.0

- An embed with alt text and a width, like `![[figure.png|A chart|300]]`,
  is published 300 pixels wide with "A chart" as its alt text. Before, the
  width was lost and became part of the alt text.
- A citation key with a colon in it, like `[[smith:2017]]`, is published as a
  citation. It used to go out as plain text, and the list before publishing
  didn't say so.
- A word after an `@` in a sentence, like a handle in a passage you quoted,
  stays as you wrote it when your bibliography has no entry by that name. It
  used to be published as "(jack?)". In brackets, `[@key]` is still a
  citation.
- The settings say when there are no notes in your **Papers folder**, and when
  no note has your **Citation key property**.
- When a link to a paper note won't cite, the list before publishing also
  says that a note without a citation key property only cites when it's named
  for its key.
- When a citation style isn't found, the message says you can use the path to
  the `.csl` file, for a Zotero that keeps its data somewhere else.

## 1.3.0

- An image with a line in italics right under it, like
  `*A raised bed in March.*`, is published as a figure with that line as its
  caption. That's how a caption looks in Obsidian. A site that takes
  Markdown gets the image and the caption in italics as two paragraphs, and
  can show them as a figure.

## 1.2.2

- An image alone in its paragraph no longer shows its alt text under it on
  your site. The alt text is still there for readers who can't see the image.

## 1.2.1

- Images are uploaded only once the post is sure to go. An update with
  nothing to send, or one you cancel at a question, no longer uploads them.

## 1.2.0

- Markdown images of files in your vault, like `![A raised bed](bed.png)`,
  are uploaded with the post, as `![[bed.png]]` always was. They used to go
  out with a path no site has.
- If a new post's address never made it into the note, because Obsidian
  closed while it was sending, the connection dropped or the note couldn't
  be written, the next publish of that note asks whether the post is on your
  site already. You can give its address, which In the Open checks, or
  publish it as new. It used to make a second post, or your site turned it
  down.

## 1.1.0

- When you publish a note for the first time, In the Open finds your
  published posts that link to it, and offers to update them. Their links
  were plain words while the note had no post, and now they go to it.

## 1.0.3

- Before you publish, a link to a note without a post is listed by the words
  your post will show, which are the link's alias when it has one. The list
  used to show the note's name, which read as if the post would show that.
- A link to a note that's only a draft is now plain words in your post, like a
  link to a note you haven't published. It used to go to the draft's address,
  which is only meant for people you give it to.

## 1.0.2

- Messages, settings descriptions and the README use plainer words, with less
  of Micropub's own vocabulary.
- After an update, a withdrawal or a restore, the notice no longer says your
  site shows it "once it has built it". Not every site builds its pages, so
  it now says a site that does may take a moment.
- The message about an image that isn't PNG or JPEG now says that In the Open
  only sends those two. It used to say your site only takes them.
- The README no longer says your site needs the references extension to show
  a reference list. Every Micropub site gets one.

## 1.0.1

- A post changed on your site since you last published it is asked about
  again, with **Replace it** to send the note anyway, as 1.0.0 meant: it
  stopped with "… refused it: …" instead.
- A note is sent once at a time: publishing it again while it is being sent,
  from a hotkey, a command or a menu, says so, rather than making a second
  post.
- Publishing a withdrawn post asks you to restore it first, and Restore only
  works on a withdrawn one, so the note and your site agree on where the post
  stands.
- A site address that isn't one, or isn't https, is said before anything is
  asked or written into the note, not as "Invalid URL" afterwards.
- When your site takes a post but doesn't say where it is, or its address
  can't be written into the note, the message says the post is there and how
  to keep the next publish from making a second one.
- Posts and images go with their length, not in chunks, which some servers
  take badly.

## 1.0.0

The first release, for the plugin directory: everything from the betas, as
1.0.0-beta.3 left it. Publish a note to your website over Micropub, with its
citations formatted and its reference list, its images, drafts, updates,
categories, and withdrawing and restoring a post; and without pandoc
installed, with pandoc's own built-in version.

## 1.0.0-beta.3

- Publish without pandoc installed: In the Open offers to download pandoc's
  own built-in version the first time, 17 MB, once, and runs it inside
  Obsidian. An installed pandoc still comes first. Tested with pandoc 3.13,
  up from 3.7, whose reference lists differ slightly: a journal article
  without a journal now has its title in italics.

## 1.0.0-beta.2

- A category your site doesn't have yet is asked about before anything is
  sent, with the ones it does have, instead of stopping the publish: a site
  that takes new categories makes it. **Set categories** takes a new one too,
  and opens with the note's own when your site doesn't list its categories.

## 1.0.0-beta.1

- Publish a note to your website over Micropub, with its citations, its
  reference list and its images, and update it by publishing it again. An
  update says what changed, sends nothing when nothing did, and asks before
  replacing a post that was changed on your site.
- Withdraw a post, and restore it, without breaking the links to it. Say
  why, and a site that takes it shows the reason on the post's page.
- Publish a note as a draft first, to see it on your site before anyone
  else does, on a site that takes drafts. Withdrawing a draft discards it.
- New post makes a note from a post template, which is yours to edit.
- Publishing a note without a summary asks for one first, and keeps it in
  the note.
- A category your site doesn't have is caught before anything is sent, with
  the ones it does have. **Set categories** offers your site's categories to
  pick from.
- A post's title bar shows where it stands, Draft, Published or Withdrawn,
  and its next step: publish as a draft, then publish. The note keeps it as
  `post-status`.
- A site that takes the references extension gets the post as Markdown with
  its references apart; any other gets it as HTML.
