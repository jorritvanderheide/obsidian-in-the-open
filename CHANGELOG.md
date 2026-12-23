# Changelog

What changed in each release of In the Open, newest first. What counts as
breaking is in [Compatibility](docs/compatibility.md).

## Unreleased

- **One Publish row on a note's menu.** Right-click a note and choose
  **Publish** for Publish note, Publish note as a draft and Set categories,
  and for Withdraw note and Restore note on a note that has a post. They used
  to be rows among Obsidian's own, mixed with other plugins' items.

## 2.3.1

- When In the Open can't read your citation style, or an image in your note,
  it says so, and what to do. Before, it said this was a bug.
- An image in your note that Obsidian can't find, like one whose name has a
  typo, is named before anything is sent, with what to do. An image on the web,
  written with its address, goes out in the post as written. Before, both
  stopped publishing with a message that this was a bug.

## 2.3.0

- A note whose properties have a mistake in them is said to have one, in the
  words Due Credit and Take the Floor use. Before, In the Open said its
  properties couldn't be read.
- Publishing, withdrawing, restoring and **Set categories** check the note's
  properties before they ask you anything or send anything to your site.
  Before, publishing could ask for a summary it then couldn't save, and
  withdrawing could withdraw the post on your site and then fail to say so in
  the note, with only Obsidian's own error to go by. When the properties break
  while a command runs, the message says what your site did and what to set
  in the note.
- **New post** says when the post template's properties have a mistake in
  them, or when the title doesn't fit in them, before it makes the note.
  Before, it made the note and then failed with Obsidian's own error.
- On macOS and Windows, when **Template folder** writes a folder with other
  capitals than your vault has it, like `templates` for `Templates`, **New
  post** says so and asks you to write it as Obsidian shows it. It says the
  same for a template folder Obsidian hides, like `.templates`. Before, it
  failed with the message "Folder already exists", or made a second folder
  inside the first. A title that differs from an existing note's name only
  in its capitals is said to be taken, before the note is made.
- When the connection to your site breaks off while your site is answering
  a request that changes something, like publishing or withdrawing a post,
  In the Open says your site may have done it already, and asks you to
  check your site before you try again. When it breaks off during a
  question, like what your site takes, it says it couldn't reach your site.
  Before, it showed only Node's own error, like "aborted".
- When your site gives an address that isn't a web address, for an image it
  took, for where to send posts, or in a redirect from its home page, In
  the Open says so, with what the site gave. Before, it showed only "Invalid
  URL".
- A **Citation style** saved as a path with a folder in it, like
  `Styles/journal.csl`, is found in your vault, the way a **Bibliography**
  path is. Before, In the Open looked for it in Obsidian's own folder, and
  said there was no citation style there.
- An error In the Open has no message for is said to be a bug, with a
  request to open an issue and the error at the end, as Due Credit says it.
  Before, it showed only the error itself, like "Cannot read properties of
  undefined".
- In the list of links that will be plain text on your site, the papers
  your bibliography doesn't have and the links to no note are said as Due
  Credit and Take the Floor say them. When only one link is lost, the
  dialog says so in the singular, and under the links to no note the list
  says how a link usually ends up there. Before, it spoke of a single link
  as "these", and said a lost citation would show as a plain name.
- A note you publish from the file menu while it's open in another pane
  goes out as that pane shows it. Before, only the note you were in was
  read from its editor, and the file could be a couple of seconds behind
  what you had just typed.

## 2.2.0

- Updating a post uploads only a new or changed image. Before, every image
  was uploaded again on every update, and since Micropub can't take an image
  back, each update left another copy of each image on your site. In the
  Open remembers, on this computer, the address each image got, by a
  fingerprint of its content, and uses it again while your site still
  serves it.

## 2.1.0

- **Citation style** ends with **Another .csl file…**, which opens a file
  dialog. Pick a style Zotero doesn't have, or one in the `styles` folder of a
  Zotero data folder you moved, which the list couldn't find.

## 2.0.0

**Changes that need you to do something:**

- **Install pandoc.** The built-in pandoc, which In the Open downloaded when
  you had none, is gone. Install pandoc from
  [pandoc.org](https://pandoc.org/installing.html). On a computer where you
  can't install programs, download pandoc's zip file, unpack it, and set the
  full path to `pandoc` under **Pandoc**. Without one, publishing says so.
  The built-in pandoc you downloaded before stays in your cache folder until
  you delete it: `~/.cache/obsidian-citation-core` on Linux,
  `~/Library/Caches/obsidian-citation-core` on macOS and
  `obsidian-citation-core\Cache` in `%LOCALAPPDATA%` on Windows. Only
  older versions of Due Credit and Take the Floor still use it.
- **The Papers folder setting is gone.** A paper note now needs the
  **Citation key property**, `citekey` by default, or a name that is its key.
  Without either, a link to it is published as its words. The property is
  also what keeps the warning before you publish: when Better BibTeX changes
  a key, a link to a note with the property is listed as a paper your
  bibliography doesn't have. A link to a note named for its key but without
  the property is listed with the notes you haven't published. Paper Trail
  writes the property for you.

**New:**

- The check before you publish is pandoc's own. Pandoc runs once with In the
  Open's filter and says which links would go out as plain words, so the
  list always agrees with the post. It lists papers your bibliography
  doesn't have, links to no note, and links to notes of your own without a
  post on this site. A missing key comes with the one it most likely
  became, as "did you mean marsh2024a?".
- The list of lost citations before you publish no longer lists a link to a
  note you haven't written yet, like `[[Situated knowledge]]`, since no
  citation key has a space in it.
- **Citation style** is a list of the styles Zotero has installed, by the
  names Zotero shows, like "American Psychological Association 7th
  edition", with "Chicago author-date (pandoc's own)" first. Before, you
  typed a style's file name or path. A style you set that way stays in the
  list.
- The settings say what they found. **Pandoc** says which pandoc In the Open
  found, like "Found pandoc 3.13 at /usr/bin/pandoc.", or what's wrong.
  **Bibliography** says how many works it found in the file. **Citation
  style** says when Zotero's styles folder has no styles. The settings look
  again when Obsidian starts, half a second after you change one, and when
  you close them. The groups are in a new order: your site, pandoc,
  citations, then posts.
- A **Bibliography** that isn't a `.bib` file, like a CSL JSON export, stops
  publishing with a message, and the settings tab says so too. Before, its
  links were published as plain text without a word. A `.bib` that can't be
  read stops it with a message too.
- In the Open reads the keys in your bibliography itself and hands them to
  its filter. On Windows, a bibliography under a user folder with a letter
  like ö in its name, as Jörg's, could go unread, and every citation was
  published as plain text.
- Pandoc 3.0 and 3.1 are refused with a message, since the check before you
  publish needs what pandoc 3.1.1 added. An older pandoc from 3.1.1 on is
  warned about every time you publish and under **Pandoc** in the settings,
  where it was once a session.
- On a Mac, pandoc is found where its installers put it, `/usr/local/bin` or
  `/opt/homebrew/bin`, which an app started from the Dock doesn't see. On
  Windows, a `~\` path in the settings is your home folder too.
- A pandoc path pasted with quotes around it, as Windows' "Copy as path"
  writes it, works under **Pandoc**.
- A Markdown embed of a file that isn't an image, `![](Notes.md)`, is listed
  with what your site won't show. It was left out of the post without a
  word.
- An image by reference of a note, `![x][r]` with `[r]: Notes.md`, is left
  out, as `![](Notes.md)` is. A note that starts with an invisible byte order
  mark, which some Windows editors write, keeps its properties out of the
  post.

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
