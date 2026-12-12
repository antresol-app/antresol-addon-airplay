## Speakers list in settings

- The settings page («Home speakers») now lists the speakers OwnTone found, as an inset grouped list: an icon for the kind of device (speaker, smart speaker, set-top box, TV, cast device, computer, group), its name, what it is and the protocol it speaks, and whether it asks for a code or a password. The list refreshes while the page is open, and says so when no speaker is in sight.
- OwnTone reports only the protocol and the name of an output, so the kind is read from the name; a name that says nothing keeps the protocol's default (a speaker for AirPlay, a cast device for Chromecast). The picker uses the same icons.
- Once OwnTone is found, how it works folds under «How it works»; the compose block to add shows only while OwnTone is missing, and the text no longer ends in a colon that points at nothing.
- `GET state` gives each output a `device` field beside `kind`.
- Needs Antresol v0.8.30 or later.

## Release

- The release assets are built by GitHub Actions from the tag: the build and the tests run on the core the manifest's `minCore` names.
