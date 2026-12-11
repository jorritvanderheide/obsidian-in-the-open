# Security policy

## Supported versions

Security fixes go into the latest release of In the Open. Older releases don't
get separate fixes, so please update before you report.

## Reporting a problem

Please don't open a public issue for a security problem. Report it privately
through GitHub instead:

https://github.com/jorritvanderheide/obsidian-in-the-open/security/advisories/new

Include your versions of In the Open, Obsidian and pandoc, your operating
system, the software your site takes posts
with (its Micropub endpoint), and the steps to reproduce it. I'll look into
your report before anything about it is made public.

## What counts

In the Open sends the note you publish to the site you set, with your token.

- It runs the pandoc you installed on the note you publish, twice: a quick
  run that checks the links, then the post. It first asks pandoc for its
  version, and the settings tab asks too, to say which pandoc it found.
- It reads that note and the images in it, the citation keys and posts of
  the notes it links to, your bibliography, your citation style, whether
  strict line breaks are on in your vault's settings, and the folders on your
  PATH, and on a Mac the folders its installers use, to find pandoc. The
  first time a note is public, it reads which of your notes link to it. It
  reads the post status of the notes you have open, for their title bar. The
  settings tab reads the properties of every note, your bibliography to count
  its works, and every style file in Zotero's styles folder, for the names in
  its list of citation styles.
- For each publish, it writes the files pandoc needs to a temporary folder
  and removes them afterwards. Until it hears back about a new post, it keeps
  the note's path and the time in Obsidian's local storage on this device,
  and so it uploads each image once, the address your site gave each image,
  by a fingerprint of its content.
- Into the note you publish it writes only the post's address and status, a
  summary you type in, and categories you set. **New post** also makes a
  note, and the template it starts from, in a template folder it makes if
  there's none.

[Section 11 of the README](README.md#11-network-and-file-disclosure) has the
full list. These are security problems:

- Sending anything the README doesn't list, or sending to anywhere but your
  site.
- Your token leaving Obsidian's keychain for anywhere but your site's
  Micropub and media endpoints, the addresses it takes posts and images at.
  That includes `data.json`, a log, a notice, or another site a request is
  redirected to.
- Writing anywhere in your vault but the `published-url` and `post-status`
  properties of the note you publish, withdraw, restore or discard, its
  `summary` when you type one in, its `categories` when you set them, a
  note **New post** makes, and `Post.md` in the template folder when it isn't
  there.
- The text of a note changing what pandoc reads, writes or runs, or making
  In the Open run anything but pandoc.
- Something you wrote for yourself, like a comment, reaching your site.

Problems in your site's Micropub endpoint belong to whoever makes it, and
problems in pandoc itself to [pandoc](https://github.com/jgm/pandoc).

A bug that publishes the wrong text, or leaves something out, is serious too,
but it isn't secret. Please report it as a normal issue, so others can see it.
