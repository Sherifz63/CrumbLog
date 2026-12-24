# Preferred image sources

Images placed here are used instead of the Cookie Run Wiki's the next time
`python3 tools/build_ovensmash.py` runs.

| Folder | What goes in it | Credited on the site as |
| --- | --- | --- |
| `models/` | 3D models: each Cookie's standard look and each outfit | CookieRun Comic Studio |
| `illustrations/` | Official illustrations of Cookies and outfits | Devsisters (official assets) |

Name each file after the Cookie or outfit id, as listed in `ids.txt`:

    models/peach.png                      Peach Cookie, standard 3D model
    models/peach--martial-paragon.png     Peach Cookie's Martial Paragon outfit, 3D model
    illustrations/peach.png               Peach Cookie illustration

PNG, WebP or JPEG. A transparent background works best, because the site trims
every figure to its outline. Anything not supplied here keeps the wiki image.

The outfit illustrations here come from Devsisters' official OvenSmash fan kit, the public Dropbox folder
linked from <https://coo.kie.run/cos-fankit>. It has no illustration yet for the outfits that still show
their in-game look on the site.
