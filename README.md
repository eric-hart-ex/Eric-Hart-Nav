# Eric-Hart WorkSpace

Eric-Hart WorkSpace is an independent static personal bookmark website. It is not a Chrome extension and does not use Chrome APIs.

## Features

- Multi-level bookmark folders imported from a browser HTML export
- Responsive card grid with favicons
- Folder navigation and local search
- GitHub Pages compatible; no Docker, database, or backend required

## Run locally

The site loads `data/bookmarks.json`, so serve the repository with any static file server. GitHub Pages serves it automatically from the repository root.

## Update bookmarks

```bash
node tools/import-bookmarks.js path/to/bookmarks.html
```

The helper writes `data/bookmarks.json` and prints only the number of excluded bookmarks. It does not write an exclusions report. Login pages, dashboards, subscription links, local addresses, and possible credential-bearing URLs are excluded from the public dataset.

## License

MIT License. See [LICENSE](./LICENSE).
