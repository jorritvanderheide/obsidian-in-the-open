# Architecture

In the Open turns a note into a Micropub post and sends it to your site. What a
post looks like on the wire is specified in [Micropub](micropub.md):
Micropub, and the references extension. That page is the contract, and a
change to what is sent is made there first.

## Layers

The rules every plugin shares are in
[obsidian-citation-core](https://codeberg.org/BW20/obsidian-citation-core), a
library In the Open shares with its sibling plugins and bundles into
`main.js`: how a note is read (`prepare`, `readingArgs`) and its citations
formatted (`citingArgs`), what cites and the check before publishing
(`checkArgs`, `runCheck`, `lostCitations`, `lostDialog`), links to published
notes (`linkPosts`), what a post won't show as Obsidian does (`unshown`), the
bibliography's keys (`bibliographyKeys`), Zotero's styles (`installedStyles`,
`styleChoices`), and running the pandoc you installed (`pandocFor`). What
only In the Open decides is in its own `src/core/`, pure and tested: what
makes a note a post, its settings and Micropub. The rest wires the two to
Obsidian.

| Path | What it holds |
| --- | --- |
| `src/core/settings.ts` | The settings shape, defaults and loading, and where the settings are, for a message to point to (`SETTINGS_TAB`). Pure, with a test named after it. |
| `src/core/post.ts` | A post in pandoc's terms: the properties it takes (`postProperties`: the summary, the categories and the slug), the metadata pandoc gets (`postMetadata`: the title, the language and, as HTML, the reference list's heading), pandoc's arguments for Markdown or HTML (`postArgs`, on the core's `readingArgs` and `citingArgs`), the references `post-references.lua` writes (`readReferences`), and the links to notes of your own (`ownNote`) without a post here (`unpublished`). Pure, with a test named after it; some of its tests make posts through a real pandoc. |
| `pandoc/post-references.lua` | Takes the reference list out of a Markdown post, after citeproc, and writes each entry as JSON, for the references extension. Bundled as text, and written out by the core's `withFiles` as one of In the Open's own files. |
| `src/core/micropub.ts` | Micropub as In the Open speaks it: finding the endpoint, `q=config` and `q=source`, the requests' bodies, an answer's error, an address a site gives (`addressFrom`), images and their upload, whether an address is on your site, and whether a post goes out as Markdown or HTML. Pure, with a test named after it. |
| `src/core/status.ts` | Where a note's post stands and its address, from its `published-url` and `post-status`, its next step in the title bar, which posts another post may link to, when a send makes a note public, and what a command says when the note's properties have a mistake in them, before it starts (`brokenProperties`) or after the site acted (`notRecorded`). Pure, with a test named after it. |
| `src/core/links.ts` | Which published posts link to a note, to update once it has a post. Pure, with a test named after it. |
| `src/core/uploads.ts` | The images uploaded, for each site, by a fingerprint of their content, so an image the site has already isn't uploaded again. Pure, with a test named after it. |
| `src/core/sending.ts` | The new posts sent without hearing back, by their note's path, until the note has the post's address. Pure, with a test named after it. |
| `src/core/menu-groups.ts` | Where the plugin's items go on a note's right-click menu, and the order of the groups that Loose Ends, Paper Trail, Due Credit, Take the Floor and In the Open add to it. The same file in all five. |
| `src/core/steps.ts` | What publishing does next: whether a send may go, whether to compare and what to do when nothing changed, whether to ask what kind of update it is, the status the request sets, whether to say what the post won't show as Obsidian does, and the notices and questions those lead to. Pure, with a test named after it. |
| `src/core/template.ts` | The post template the plugin ships, filling in its title, whether its properties still read once it is filled in (`templateRefusal`), the folders a path is in (`pathsTo`), and whether Obsidian hides it (`hidden`). Pure, with a test named after it. |
| `src/http.ts` | What goes over the wire: Node's `https`, which never follows a redirect with the token. |
| `src/site.ts` | A site: its endpoint and what it takes, and the requests that carry the token, telling a request the site turned down from a server's own error. |
| `src/commands/publish.ts` | Publishing a note, as a draft or not, updating it, withdrawing and restoring it, discarding a draft, and asking which posts that link to a newly public note to update. |
| `src/commands/new-post.ts` | New post: a note from the template, seeded when it's missing, marked as a post. Nothing is written in a template folder Obsidian hides, or one on the disk with other capitals than Obsidian lists it by. |
| `src/commands/set-categories.ts` | Set categories: the site's categories, from `q=category`, or a new one, picked and written to the note. |
| `src/ui/` | The settings tab, with the token as one of Obsidian's secrets and what it found about pandoc, the bibliography, Zotero's styles and the key property, in the core's words (`pandocStatus`, `bibliographyStatus`, `styleStatus`, `keyPropertyStatus`), the dialogs, the category picker (`category-picker.ts`), and a post's status and next step in its title bar (`title-bar.ts`). |
| `src/context.ts` | What a command needs from the plugin, and nothing else: the app, the settings, and saving them. |
| `src/main.ts` | Registers the six commands, the file menu items, and the title bar, which follows the open notes. Sends one note at a time, and after a note's first public send, updates the posts that link to it, one at a time, when you agree. A failure becomes a notice, with the core's `failureMessage`: one In the Open or the core wrote a sentence for as written, and any other as a bug. |
| `styles.css` | The post's status in the title bar. |
| `src/modules.d.ts` | What esbuild bundles: the filters, the core's and `post-references.lua`, as text, and the core's font as bytes. `vitest.config.ts` loads them the same way for the tests. |

**Every decision belongs in the core**, or, for Micropub, in pure code here
with a test named after it. `commands/` and `ui/` wire it to Obsidian and
decide nothing.

## Publishing, from start to finish

1. **Check the settings.** The site's address has to be an https one
   (`siteHost`), the bibliography has to be a `.bib` (`isBibFile`) that
   exists, and the citation style has to exist. The
   command has to fit where the post stands (`refusal`): a withdrawn post is
   restored before it's updated. The note's properties have to read
   (`checkProperties`), since publishing ends by writing into them. One send
   at a time for each note.
   A note without a summary is asked for one, which goes in the note.
2. **Ask the site what it takes.** Its home page names its Micropub endpoint
   (a `Link` header or a `<link rel="micropub">`), followed through redirects
   without the token; `q=config` says whether it takes the references
   extension, and so whether the post goes as Markdown or as HTML, where
   images go, and whether it takes drafts. For a note with a post, `q=source`
   gives that post as the site has it, draft or not, and for a note with
   categories, `q=category` gives the site's: a new one is asked about. The
   token comes from Obsidian's keychain, and goes only over https, never
   through a redirect.
3. **Read the note**, from an editor it's open in (`noteText`), and
   **prepare** it with the core (`prepare`, with `postMetadata`). The vault
   it's given reads no note, so an embedded note stays out of the post. A
   link to a note with a post on this site goes to the post (`linkPosts`).
4. **Find pandoc:** the one the **Pandoc** setting names, asked its version
   (the core's `pandocFor`). One too old is refused, and an old one's notice
   is shown on every publish.
5. **Check the links.** In the Open reads the bibliography's keys
   (`bibliographyKeys`) and hands them to the filter, and pandoc runs once
   with the core's `checkArgs` (`runCheck`). The filter's report gives the
   papers the bibliography lacks and the links to no note (`lostCitations`),
   and the links to notes without a post here (`unpublished`). They're
   confirmed, the lost citations in the core's words (`lostDialog`), each
   missing key with the one it most likely became. On a first send, what the
   post won't show as Obsidian does is confirmed too (`unshown`,
   `saysUnshown`).
6. **Check the images:** each needs alt text, and is a PNG or a JPEG.
7. **Run pandoc** with `postArgs`, from a temporary folder, with a
   placeholder for each image, and read the post and, as Markdown, its
   references.
8. **Compare, for an update,** with the post as the site has it
   (`differences`): what changed is said, and nothing changed is said too,
   and nothing is sent, unless the note has pictures, which can't be compared.
   For a published post, ask whether the change is one of substance: only then
   does the post say it was updated.
9. **Upload the images** to the media endpoint, now that the post is sure to
   go, and put their addresses in place of the placeholders.
10. **Send it**, as a create or an update, with `post-status` for a draft or
   a draft being published. A site's `409`, for a post changed there since,
   is asked about, and with your yes the update goes again with
   `mp-overwrite`. A new post's address goes into the note's
   `published-url`, and when the site answers `202`, In the Open asks for
   that address every five seconds, for five minutes at most, and says when
   the post is live.
