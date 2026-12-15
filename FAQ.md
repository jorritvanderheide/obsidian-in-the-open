# Frequently asked questions

Can't find your answer here? Please
[open an issue](https://github.com/jorritvanderheide/obsidian-in-the-open/issues/new/choose).

- [Connecting to your site](#connecting-to-your-site)
- [Pandoc](#pandoc)
- [Citations](#citations)
- [Publishing](#publishing)
- [Other](#other)

## Connecting to your site

### "… doesn't take your token. Check the token in Settings → In the Open."

Your site answered that the token In the Open sent isn't one it knows. The
token in **Token**, which Obsidian keeps in its keychain, has to be exactly
the one your site gave you. Spaces and line breaks around it don't count.

To see which side is wrong, send the token yourself, from a terminal, to your
site's Micropub endpoint, the address it takes posts at. Its home page names
it, in a `Link` header or a `<link rel="micropub">` tag:

```sh
curl -H "Authorization: Bearer <your token>" "https://example.org/micropub?q=config"
```

- **It answers with JSON**, such as `{"media-endpoint": …}`. Then your site
  has that token, and the one in Obsidian is a different one. Choose or create
  the secret again in Settings → In the Open → **Token**, and paste it.
- **It answers `unauthorized`** too. Then your site has a different token. Use
  the one it has, or give it this one, the way your site's own documentation
  says.

### "… isn't an address In the Open can publish to. Set your site's address in Settings → In the Open, starting with https://, as https://example.org."

**Site** in the settings isn't a whole web address, or isn't https. Set it to
your site's home page as a browser shows it, such as `https://example.org`.
In the Open only sends your token over https.

### "… didn't load, so In the Open can't find out where to send posts (error …). …"

Your site's home page, the address in **Site**, answered with an error. In the
Open looks on that page for where to send posts, so it couldn't go on. Check
that **Site** is your site's home page, such as `https://example.org`, and
that it opens in a browser.

### "… doesn't say where to send posts. …"

The home page loaded, but it doesn't point to a Micropub endpoint, the address
your site takes posts at. A site that takes Micropub says where it is, with a
`Link` header or a `<link rel="micropub">` in its page's head. Your site's own
documentation says how to turn it on.

## Pandoc

### "Couldn't find pandoc. If you installed it, set the full path to it in Settings → In the Open. …"

In the Open runs the pandoc you installed, and it didn't find one on your
PATH, or on a Mac in the folders its installers use. Obsidian doesn't always
see the same PATH as your terminal, so it can miss a pandoc that's there. To
find yours, run `which pandoc` (macOS, Linux) or `where pandoc` (Windows) in a
terminal, and set Settings → In the Open → **Pandoc** to the path it shows.

If that finds nothing, install pandoc from
[pandoc.org](https://pandoc.org/installing.html), and restart Obsidian. On a
computer where you can't install programs, download pandoc's zip file, unpack
it anywhere, and set **Pandoc** to the full path of the `pandoc` program
inside it. The settings say under **Pandoc** which pandoc they found.

### "Couldn't find pandoc at "…". Check the path in Settings → In the Open, or set it back to "pandoc"."

The path in **Pandoc** doesn't lead to a pandoc. Fix the path, or set it back
to `pandoc`, and In the Open uses the pandoc on your PATH.

### "Couldn't run pandoc at "…". Check the path in Settings → In the Open: it should be the pandoc program, not the folder it's in."

Something is there at the path in **Pandoc**, but it isn't a program In the
Open can start. Usually it's a folder. After you unpack pandoc's zip file,
for example, it's easy to set the path to the folder you unpacked, like
`pandoc-3.13`, where it should be the program inside it. That's
`bin/pandoc` in that folder on macOS and Linux, and `pandoc.exe` on Windows.
The code in brackets at the end of the message, like `EACCES`, is what your
computer said.

### "Your pandoc is version …, and it needs to be 3.6.4 or later. Update pandoc, or set the full path to a newer one in Settings → In the Open."

The pandoc In the Open found is older than 3.1.1, and can't read the links in
your note at all. Update it from [pandoc's website](https://pandoc.org/installing.html).
If you have a newer pandoc somewhere else, set its full path in **Pandoc**.

### "Your pandoc is version …, which turns some citations into plain text. Update it to 3.6.4 or later."

Pandoc 3.1.1 to 3.6.3 runs, but leaves some citations as plain text without
saying so. A citation key with a colon, like `[[smith:2017]]`, stays text, and
so does a link to a heading. Sometimes every citation stays as written.
In the Open says this every time you publish, and under **Pandoc** in the
settings, and publishes anyway.
Ubuntu 24.04 and Debian 13 install a pandoc in this range. Update it from
[pandoc's website](https://pandoc.org/installing.html), or set the full path
to a newer one in **Pandoc**.

## Citations

### "There's no bibliography at …"

Settings → In the Open → **Bibliography** points at a file that isn't there.
Point it at the `.bib` file Better BibTeX exports, or clear it to publish
without citations.

### "In the Open reads a .bib file, and … isn't one, so no link would become a citation. …"

Settings → In the Open → **Bibliography** points at a file of another kind,
like a CSL JSON export. In the Open reads citation keys from a `.bib` only.
In Zotero, choose File → Export Library…, pick the format Better BibTeX, tick
Keep updated, and point **Bibliography** at the `.bib` file it saves.

### "In the Open couldn't read the bibliography at …. Check that the file is there and that you can open it."

The bibliography is there, but In the Open couldn't open it. Usually another
program has it locked, or your user account isn't allowed to read it. Check
that you can open the file in a text editor, then publish again.

### "There's no citation style at …"

The style chosen under **Citation style** is no longer in Zotero's styles
folder, `~/Zotero/styles`. Maybe you removed it in Zotero. Pick another one
under **Citation style**, or install it again in Zotero (Settings → Cite). If
you picked the file with **Another .csl file…**, it was moved or deleted: pick
it again where it is now.

A style saved as a path with a folder in it, like `Styles/journal.csl`, is
read from your vault, the way a **Bibliography** path is. The message names
the full path In the Open looked at. Put the file back there, or pick it
where it is now with **Another .csl file…**.

If you moved Zotero's data folder, In the Open doesn't find its styles, and
the list has only Chicago author-date, pandoc's own style, and **Another .csl
file…**. Choose that, at the end of the list, and pick the style in the `styles`
folder of your Zotero data folder.

### "In the Open couldn't read the citation style. Check that you can open the file, or choose another style in Settings → In the Open → Citation style. (…)"

The style chosen under **Citation style** is there, but In the Open couldn't
open it. Usually your user account isn't allowed to read it, or the path
points at a folder. The path and what your system said are at the end, in
brackets. Check that you can open the file in a text editor, or pick the style
again with **Another .csl file…**.

## Publishing

### "… is withdrawn. Restore it first, then publish it again to update it."

A withdrawn post stays withdrawn on your site until it's restored, so
publishing the note would only change its text there. Run **Restore note**
first, then publish the note to update it.

### "Is … on your site already?"

The last time you published this note, its address didn't make it back into
the note. Obsidian may have closed while it was sending, the connection may
have dropped, or the note couldn't be written. Your site may have the post
anyway.

Open your site and look for it. If it's there, choose **Give its address** and
paste the post's address. In the Open checks that the page is there, writes
the address into the note, and the next publish updates that post. If it
isn't there, choose **Publish it as new**.

### "… took the post but didn't say where it is, so … doesn't know its address. …"

Your site made the post, but didn't send back its address. The note keeps
that address to know which post is its own, and without it, publishing again
would make a second post. Find the post on your site, and put its address in
the note's `published-url` property before you publish it again.

### "… is on your site, at …, but its address couldn't be written into the note: …"

The post was published, but writing its address into the note failed, for
example because the note was moved or its properties have a mistake in them.
Fix a mistake in the properties first, in source mode, where Obsidian shows
what's wrong. Then put the address from the message in the note's
`published-url` property before you publish it again. Otherwise, publishing
makes a second post.

### "… doesn't say that it takes drafts, so In the Open didn't send this one. …"

You published a note as a draft, but your site doesn't say it takes drafts.
When In the Open asks what it takes (Micropub's `q=config`), the answer
doesn't list `draft` under `post-status`. A site that doesn't know about
drafts would publish one straight away. Publish the note instead, or ask
whoever runs your site to add drafts.

### "… is published already, at …, so it can't be a draft again. Publish it to update it."

A post can go from draft to published, but never back. To change a
published post, publish the note again, and that updates it. To take it down,
withdraw it.

### "A link will be plain text on your site"

Before it sends, In the Open runs pandoc once to find the links that will go
out as plain words, and lists them. A link to a note you haven't published, or only sent as a draft, shows the
same words it shows in Obsidian: `[[Raised beds|my post on beds]]` becomes
"my post on beds", and `[[Raised beds]]` becomes "Raised beds". A draft's
address is only for the people you give it to, so a post never links to one.
When you publish that note, In the Open offers to update this post, and the
link goes to the new post.

The same list has links to papers your bibliography doesn't have, and links
to no note at all. Those go out as plain text instead of citations. For a
paper, usually Better BibTeX changed the key, or its auto-export hasn't run
since you added the paper. A link to no note is often a paper you cited by
its key before the auto-export added it, or a note you haven't written yet
whose name is one word. When a key in your bibliography is close to the
missing one, the list says which, as "(did you mean marsh2024a?)".

A paper note is known by its citation key property, `citekey` by default.
Without it, a paper note is one of your own notes to In the Open. It still
cites when it's named for its key, but when Better BibTeX changes that key,
the list shows it with the notes you haven't published. You can publish
anyway, or cancel and fix the link first.

### "Your site won't show everything as Obsidian does"

The first time you send a note, In the Open lists what in it your site will
show otherwise than Obsidian does, or not at all: callouts, which are quotes
without their kind or folding, math and Mermaid diagrams, which show as their
code, embedded notes and plugin blocks, which are left out, and links to a
heading or a block in the note itself, which are their words. On a site that
takes Markdown, highlights and image widths too. [What happens to your
note](README.md#61-what-happens-to-your-note) has every one.

Nothing is wrong with the note. Choose **Publish anyway** to send it as the
list says, or **Cancel** to change it first. In the Open asks only the first
time, so an update doesn't ask again.

### "A post links to …" or "… posts link to …"

The note you just published is public for the first time, and some of your
published posts link to it. They went out while it had no post, so the link
shows as plain words. Choose **Update it** or **Update them**, and each one is
published again, one at a time, with the link to the new post. You get the
usual questions for an update, like whether it's a real change.

Each update sends its note as it is now. If you've changed one of them since
you published it, and you're not ready to send that yet, choose **Cancel** and
update that post later yourself. Drafts aren't listed: a draft picks up the
link when you publish it.

### "… has no alt text, the words a reader gets when they can't see an image. …"

Every image you publish needs alt text. A reader who can't see the image, or
whose browser doesn't load it, gets those words instead. Write them after a
`|` in the embed, like `![[bed.png|A raised bed in March]]`, and publish
again.

### "Obsidian can't find … in your vault, so In the Open can't send it. Check the image's name in the note, or embed it again with ![[…]]."

The note has an image Obsidian can't find, so there's no file to upload. Usually the name in the
note has a typo, or the image was moved or renamed outside Obsidian. Nothing has been sent. Check
the name, or delete the image from the note and embed it again with `![[`, which offers the images
in your vault.

### "In the Open couldn't read the image …. Check that you can open the file, then try again. (…)"

An image in your note is in the vault, but In the Open couldn't open its file
to send it to your site. Usually another program has it locked, or your user
account isn't allowed to read it. The path and what your system said are at
the end, in brackets. Check that you can open the image outside Obsidian, then
publish again. The post itself wasn't sent.

### "The connection to … broke off while it was answering, so your site may have done what you asked already. …"

Your site got the request, but the connection broke before its whole answer
came back. So In the Open can't tell whether your site did it. Open the post
on your site and look. When your site withdrew it, restored it or published
its draft, set the note's `post-status` property to match, as `withdrawn` or
`published`. A new post needs nothing from you. The next time you publish
the note, In the Open asks whether it's on your site already.

### "… turned the request down. It answered: …"

Your site didn't take what In the Open sent, and the rest of the message is
its own answer. It might name a summary it requires, or a category it doesn't
take. Fix what it names in the note and publish again. If the answer is about
the site itself, it's for whoever runs the site. When the site gave no reason,
the message says so, with the error number it answered.

### "A new category": "… has no category … yet."

The note's `categories` property names a category your site doesn't have yet.
Before it sends the post, In the Open asks your site which categories it has.
A new category is often a typo of one that's already there, so it asks you
first, and lists the ones your site has. **Publish** sends it, and a site that
takes new categories makes it. A site that doesn't says so, and the post isn't
published. To change the category instead, choose **Cancel** and run
**Set categories**.

### "… was changed on your site"

Your site says the post was changed there since you last published it from
this note, by hand or by another tool. Publishing the note again would replace
that change, so In the Open asks first. **Replace it** sends the note as it
is. To keep the change, copy it into the note first, then publish. Not every
site keeps track of this. One that doesn't is simply updated.

### "The properties of … have a mistake in them, so In the Open can't …"

Something in the note's properties can't be read, like a quote that isn't
closed. Open the note in source mode, where Obsidian shows what's wrong, and
fix it. Publishing, withdrawing, restoring and **Set categories** all end by
writing into the note's properties. That's why In the Open stops before it
asks you anything or sends anything to your site.

### "…, but the note couldn't be changed to say so, because its properties have a mistake in them. …"

Your site did what you asked: it published, withdrew or restored the post, or
discarded the draft. Then the note's properties got a mistake in them before
In the Open could write the post's new status into them. Open the note in
source mode, where Obsidian shows what's wrong, and fix it. Then change the
properties the message names yourself, so the note and your site agree again.

### "The properties of the post template have a mistake in them, so In the Open can't make a post from it. …"

**New post** makes its note from `Post.md` in the template folder, and marks
it as a post in its properties. Something in the template's properties can't
be read, like a quote that isn't closed. Open the template in source mode,
where Obsidian shows what's wrong, and fix it. The path at the end of the
message says where the template is.

### "Obsidian doesn't show the template folder as it's written under Settings → In the Open → Template folder, so New post can't use it. …"

Obsidian's file list doesn't have the folder by the name under Settings → In
the Open → **Template folder**. There are two ways that happens:

- **Other capitals.** On macOS and Windows, the disk ignores capitals, so a
  `templates` folder is there for `Templates` too. Obsidian lists it only as
  `templates`, and a template folder made under the other name would land
  inside it. Write the folder under **Template folder** as Obsidian's file
  list shows it.
- **A hidden folder.** Obsidian leaves out a folder whose name starts with a
  dot, like `.templates`, and In the Open finds the template through
  Obsidian. Choose a folder that Obsidian shows in its file list.

The path at the end of the message is the folder Obsidian doesn't show.

### "The post template in the template folder is named with other capitals than Post.md, so New post can't use it. …"

The template folder has the post template under a name like `post.md`. On
macOS and Windows that's the same file as `Post.md`, but Obsidian lists it
only by its own name. Rename it to `Post.md` in Obsidian, and run **New
post** again.

### "The title "…" doesn't fit in the properties of the post template where {{title}} is filled in. …"

Your template fills in the title in its properties, as `title: {{title}}`,
and the title has something in it that the properties can't take as it is,
like a colon in "NixOS: a quiet revolution". Put quotes around it in the
template, as `title: "{{title}}"`, and run **New post** again. When the title
has a quote in it, it needs the other kind around it. A title with a `"`
fits in single quotes, as `title: '{{title}}'`, and one with a `'` fits in
double quotes. The message says which kind to use.

## Other

### A message says "This is a bug. Please open an issue"

In the Open ran into something it should never meet. One case is a report
from the check before you publish that it can't read, or a reference list
from pandoc in a shape it doesn't know. Another is an error nobody wrote a
message for, which starts "In the Open ran into something it didn't expect."
It isn't something a setting can fix. Please
[open an issue](https://github.com/jorritvanderheide/obsidian-in-the-open/issues/new/choose)
with the whole message, what you were doing, and your In the Open, Obsidian
and pandoc versions. In the unexpected one, the text in brackets at the end
helps most.

### Does it work on mobile?

No. In the Open runs the pandoc you installed, and only Obsidian's desktop app
can run a program.

### Why don't the commands have hotkeys?

You already have hotkeys In the Open knows nothing about, and a default that
collides with one of yours is worse than no default. Pick your own in Settings
→ Hotkeys.
