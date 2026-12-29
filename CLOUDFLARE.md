# Put this site on Cloudflare

This uses Cloudflare Workers, which is free for a site like this. The settings are in `wrangler.jsonc`.

1. Push this project to GitHub.
2. In Cloudflare, open **Workers & Pages > Create application** and import the repository. Stay on Workers, and don't follow the link to Pages.
3. Set these, and leave the rest alone:
   - Project name: `photobooth`
   - Build command: `npm run build`
4. Press **Deploy**. The site goes up at `photobooth.<your-account>.workers.dev`, and every push to `main` updates it.

## Use your own domain

When your domain is on Cloudflare, open `wrangler.jsonc`. Write the domain in both spots, delete the `//` in front of `"routes"` and `"base_path"`, and push. The site moves to `yourdomain/photobooth/`.

The domain needs a home page project connected to it first, or the address won't open.

## Link previews

Shared links only show a picture if the build knows the site's address.

- **On the free `workers.dev` address:** in the project's **Settings > Build**, add a build variable named `SITE_URL` with the site's full address, such as `https://photobooth.your-account.workers.dev`. Then deploy again.
- **On your own domain:** nothing to do. The address comes from `wrangler.jsonc`.

## Safety and caching

The rules are in `public/_headers`, and the build copies them into the site.

The desktop app is separate. See `desktop/README.md`.
