# PaulFlix — Internet Archive streaming integration

This build replaces the TMDB-only catalogue with a live Internet Archive discovery and playback integration for classic films.

## Deploy on Netlify

1. Download and extract this ZIP.
2. Upload the contents to the root of your Netlify-connected Git repository (or deploy the folder using Netlify Drop if your workflow supports Functions).
3. Keep the structure:
   - `index.html`
   - `netlify.toml`
   - `netlify/functions/archive.mjs`
4. Trigger a fresh Netlify deploy.
5. Open the deployed site. No API key is required for the public Internet Archive search and metadata endpoints.

## What works

- Live searchable catalogue of Archive.org movie records with an explicit public-domain rights metadata signal.
- Categories: silent, horror, comedy and animation (based on Archive metadata subjects/titles).
- Pagination and sorting.
- Item metadata lookup and automatic selection of a compatible MP4/WebM/Ogg video file.
- HTML5 playback and direct download link to the selected Archive.org file.
- Fallback link to the original Archive.org item record.

## Important rights and availability limitation

The Internet Archive is a repository, not a blanket public-domain movie licence. Rights metadata is supplied by uploaders and can be missing, incomplete, disputed, or apply differently in different countries. This app conservatively lists only records whose metadata explicitly signals Public Domain, but that is a discovery filter, NOT legal verification or a guarantee of rights. Check the rights statement and applicable law before making a title available to users. Remove any item with unclear or disputed rights.

The actual video file is hosted and delivered by Internet Archive; PaulFlix does not copy or re-host it. The video may be unavailable, removed, restricted, or in a format that a particular browser cannot play. The download link points to the original Archive file.

## API references

- Internet Archive Advanced Search API: https://doc-tools.readthedocs.io/en/ia-test-gsod/item-search-apis.html
- Internet Archive Metadata API: https://doc-tools.readthedocs.io/en/ia-test-gsod/md-read.html
