# Hosting the simulator

Checked 2026-12-14. `npm run build` (in `web/`) writes the whole site to
`web/dist/`: upload that folder to any static host.

## Putting it online

Chosen on 2026-12-14: an unlisted link for a few people we know, who are not
technical. They tap it and it opens; there is nothing to install and no sign-in.
Anyone who has the link can open it. Search engines are told not to list it
(`web/public/_headers` and the `robots` tag in `web/index.html`).

Host: Cloudflare Workers, free plan, connected to the GitHub repo. Every push to
`main` rebuilds the site. Settings on the "Set up your application" page:

| Field | Value |
|---|---|
| Project name | `heart-sim-y9yfob` (the random ending keeps the address from being guessed) |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy --assets=dist --name=heart-sim-y9yfob --compatibility-date=2026-12-08` |
| Enable Preview builds | off |
| Protect with Cloudflare Access | off (on would ask every visitor to sign in) |
| Advanced settings > Root directory | `web` |

The address is `https://heart-sim-y9yfob.<your account's subdomain>.workers.dev`.
To take it down, delete the project in its settings.

The build uses relative paths, so it also works from a subfolder (GitHub Pages).

## Is it clear to publish?

| What ships in `dist/` | Licence | Public? |
|---|---|---|
| Red Hat Text, Red Hat Display (fonts) | SIL OFL 1.1 | yes |
| Mesh topology and surface labels, from biv-me | Apache-2.0 | yes |
| three.js, uPlot, lil-gui | MIT | yes |
| **Heart shapes, from the Cardiac Atlas Project's `UKBRVLV.h5`** | **none stated** | **not cleared: permission asked for below; being shared by unlisted link meanwhile** |
| Patient data | – | none in the build |

`third-party-licences.txt` carries the licence texts and ships with the site.

## The heart-shape data

What was found on cardiacatlas.org:

- The [download page](https://www.cardiacatlas.org/biventricular-modes/) offers
  the file openly, with no licence or terms.
- Every page's footer says "All Rights Reserved".
- The general [user policy](https://www.cardiacatlas.org/wp-content/uploads/2022/10/CAPPolicyStatementUsers.pdf)
  (2009) says data, and modified or unmodified derivatives, may not be passed on
  without CAP's approval, and may not be used commercially without the
  contributing studies' permission. It is written for data you apply for; it
  does not say whether it covers this open download.
- The [intellectual property policy](https://www.cardiacatlas.org/wp-content/uploads/2022/10/CAPPolicyStatementIntellectualProperty.pdf)
  (2009) says nothing about the published atlases.

So nothing grants the right to re-host it, and any visitor's browser downloads
it. A link limited to your own team exposes far less, but it isn't expressly
permitted either. The same question applies to publishing figures.

### Request to send

To: the general address on their [contact page](https://www.cardiacatlas.org/contact-us/)
(cardiacatlasproject at gmail dot com). The team listed there is Prof. Alistair
Young and Dr. Avan Suinesiaputra, King's College London. Fill in the brackets.

> **Subject: Permission to use the UK Biobank biventricular atlas (UKBRVLV.h5) in a web-based heart simulator**
>
> Dear Cardiac Atlas Project team,
>
> I am [name, role, institution]. We have built a browser-based 3D heart
> simulator that shows how heart conditions change the heart's shape, pressures
> and flow. Its ventricles come from your biventricular atlas of 630 healthy UK
> Biobank participants (UKBRVLV.h5, downloaded from your biventricular modes
> page).
>
> The site would include a 1.6 MB file derived from the atlas: the mean
> end-diastolic and end-systolic shapes and the first 10 principal components,
> scaled by their standard deviations. It holds no individual participants'
> data. Visitors' browsers download this file to draw the heart.
>
> I could not find licence terms for the atlas on your website. Could you tell
> me whether we may:
>
> 1. host this derived file on a public website;
> 2. publish images and videos made with it, in papers and presentations;
> 3. do so for [non-commercial research and teaching / commercial use].
>
> We credit the Cardiac Atlas Project and cite Mauger et al. (JCMR 2019) and
> Petersen et al. (2017). Please let me know if you would like different wording, or if UK
> Biobank needs to approve this too.
>
> Thank you,
> [name and contact details]

When they reply, record the terms here, in [PLAN.md](PLAN.md) and in
`web/public/third-party-licences.txt`.

## If they say no

The four-chamber cohort of Rodero et al. (CC-BY-4.0, reviewed in
[DECISION_template.md](DECISION_template.md)) may be published with credit. It is
a different mesh, so the geometry, the echo measurements and the verification
would need redoing.
