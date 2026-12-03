# Hugolify theme icons: Hugeicons

The free [Hugeicons](https://hugeicons.com/) (6100+, Stroke Rounded) for
[hugolify-theme-icons](https://github.com/hugolify/hugolify-theme-icons). Hugeicons
draw on a 24x24 grid with round caps and joins, like Lucide and Tabler, in a softer
style with rounded corners, and come numbered in variants (`home-01` to `home-13`).

## Install

```yaml
# config/_default/module.yaml
imports:
  - path: github.com/hugolify/hugolify-theme-icons
  - path: github.com/hugolify/hugolify-theme-icons-hugeicons
```

Requires hugolify-theme-icons v1.7.0 or later.

## Usage

### As a complement (default)

Importing the module changes nothing on the site: Lucide stays the default set,
and Hugeicons are reached with their prefix.

```go-html-template
{{ partial "icon" "hugeicons:home-01" }}
{{ partial "icon" "solid:hugeicons:star" }}
```

In content: `{{< icon icon="hugeicons:excavator" >}}`, or `icon: hugeicons:cookie` in a block.

### As the default set

To draw the names written without a prefix with Hugeicons, the site sets it as the
default. The icons the Hugolify themes call themselves (video play and pause,
vCard, map pin, rating stars) then switch to Hugeicons too.

```yaml
# config/_default/params.yaml
icons:
  set: hugeicons
```

Content then uses Hugeicons names: `home-01`, `image-01`, `mail-01`, `call`
(Lucide's `house`, `image`, `mail`, `phone`). Switching an existing site is a
content migration: names differ between the two sets.

Hugeicons draw every name the themes call (`play`, `pause`, `contact-round`,
`map-pin`, `star`), so the module ships no alias. Its `map-pin` is a map with a
pin: for the pin alone, use `location-01`.

## Stroke weight

Hugeicons are drawn at a 1.5 stroke. This module stores them at 2, the base weight
of the outline sets, so the `icons.strokeWidth` param of hugolify-theme-icons applies
to them as it does to Lucide and Tabler: at its default of 1, Hugeicons are as light
as the site's Lucide icons. To get Hugeicons' own weight back:

```yaml
# config/_default/params.yaml
icons:
  strokeWidth: 1.5
```

The weight is site-wide, so this changes Lucide and Tabler too. A few icons (about
30, such as `cookie` or `wrench-01`) draw a dot or a detail at another weight than
their lines: it takes the line weight, as Lucide's dots do.

## Filled icons

`solid:star` fills the outline, as for Lucide: hugolify-theme-icons paints the shape
the stroke draws. The free Hugeicons have no filled style (Solid, Bulk, Duotone and
Twotone are Hugeicons Pro), so there is nothing else to serve.

## A copy of the icons, not an import

The other set modules import their icons from the upstream repository. This one
can't: Go refuses `github.com/hugeicons/hugeicons` as a module, because a few of its
file names hold characters a module may not have (`rubik's-cube.svg`, `c++.svg`,
names with a space). One such name is enough to refuse the whole repository:

```text
create zip: icons/rubik's-cube.svg: malformed file path "icons/rubik's-cube.svg": invalid char '\''
```

So the module holds a copy of the icons, in `assets/icons/hugeicons/`, made by
`scripts/sync.mjs`. The copy is normalized:

- **Names**: lowercase, `+` becomes `p`, apostrophes are dropped, any other run of
  characters outside a-z and 0-9 becomes one hyphen (`rubiks-cube`, `cpp`,
  `package-add-01`). Most odd names were duplicates of a well-named file, which is
  kept.
- **Colour**: the hard-coded `#141B34` becomes `currentColor`, so the files also work
  inline.
- **Stroke**: every `stroke-width` becomes 2 (see [Stroke weight](#stroke-weight)).

The drawings themselves are unchanged.

## Hugeicons version

The upstream commit the icons come from is in `upstream.json`. Hugeicons publishes
no tags. To move to a newer commit, in this repository:

```sh
git clone --depth 1 https://github.com/hugeicons/hugeicons.git ../hugeicons
npm run sync -- ../hugeicons
```

The script lists the files it left out and removes the icons the upstream dropped.
Then release this module: sites move to it with `hugo mod get -u`. A newer commit
may rename or remove icons: check the removed ones before releasing.

## Documentations

- [Hugeicons](https://hugeicons.com/icons) (the free icons are the Stroke Rounded style)
- [hugolify-theme-icons](https://github.com/hugolify/hugolify-theme-icons)
- [Hugolify](https://www.hugolify.io/docs/)

## Licensing

Hugolify is free for personal or commercial projects (MIT license). The free
Hugeicons (Stroke Rounded) are licensed under the MIT license, © Hugeicons: see
[LICENSE-hugeicons.md](LICENSE-hugeicons.md). This module holds only those; the
Hugeicons Pro styles are under a license that forbids redistributing them.
