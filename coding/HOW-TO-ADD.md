# Adding coding notes

Everything on the Coding notes pages comes from one file: `coding/topics.json`.
Edit it on GitHub (pencil icon), commit, and the site updates in a minute or two.
The page looks like a code editor: each topic is a file (`<id>.md`) in the sidebar, sorted into folders by its `tag`. Until a topic has pages, its file is faded, says "empty", and opens to a "still in the notebook" placeholder.

## 1. Upload the pages

Take a photo or scan of each notebook page (JPG or PNG is best, so they show right on the page).
Upload them to `coding/files/<topic id>/` (on GitHub: **Add file → Upload files**, and type the folder path in front of the name), for example:

```
coding/files/git/page-01.jpg
coding/files/git/page-02.jpg
```

## 2. Point the topic at its pages

Find the topic in `coding/topics.json` (ids: `html`, `css`, `javascript`, `ruby-cpp`, `react`, `linux-terminal`, `github-git`, `sql`, `neetcode-150`) and fill in its `"pages"` list. To add a brand new topic, add a block inside `"topics": [ ... ]` (put a comma between blocks):

```json
{
  "id": "git",
  "title": "Git & GitHub",
  "tag": "tools",
  "when": "Summer 2025",
  "blurb": "Branches, commits and how not to lose my work.",
  "thoughts": "Optional: a few lines about learning this.\n\nA blank line starts a new paragraph.",
  "pages": ["files/git/page-01.jpg", "files/git/page-02.jpg"],
  "documents": []
}
```

- `id` is the topic's web address and file name: this one opens at `coding/#git` and shows as `git.md`. Lowercase, no spaces. (Old `coding/topic.html?t=git` links still work.) To show a different file name, add `"file": "git-and-github.md"`.
- `tag`, `when`, `blurb` and `thoughts` are all optional.
- `tag` is the folder the file sits in (spaces become dashes, so "interview prep" is `interview-prep/`). Folders appear in the order their first topic is listed.
- A page can carry its own caption: `{ "file": "files/git/page-01.jpg", "caption": "merge vs rebase" }`.
- Topics show in the order they're listed. The page opens on the last topic that has pages, unless the link names one.
- `thoughts` shows under `// what I thought of it`; pages show as a strip you can click to flip through.
- `documents` show as `import` lines, like the class notes: `{ "title": "All pages", "file": "files/git/git-notes.pdf", "note": "6 pages" }` for a PDF or a link.

## NeetCode 150

The NeetCode 150 topic also has `"list": "neetcode150.json"`, which adds the typed-up pattern notes and the full problem list under the scanned page.
- To add notes for another day, add a block to `"notes"` in `coding/neetcode150.json`: `{ "day": "November 2nd", "topics": [{ "title": "Intervals", "category": "Intervals", "patterns": [{ "name": "Merging overlaps", "text": "..." }] }] }`. `category` must match a category name in the list below it; that category then gets an "in my notes" link.
- A pattern with no `"text"` shows as just the highlighted heading.
