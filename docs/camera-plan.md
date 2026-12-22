# Replay camera plan

Use the same ADS-B time, position and aircraft orientation model across the views. Stop the aircraft at the last archived position. Keep aircraft dimensions, surveyed heights and horizontal distances on the same scale.

## South Military Trail

[Implemented view](https://learjet60.danroy.uk/#view=site&cam=ground) · [Observer geometry](observer.md)

- Put an eye 1.7 m above the west sidewalk at two positions on either side of the impact latitude. Show the observer on a north-up map.
- Keep the eye still. Offer a fixed wide field and a lens that tracks the jet. Keep the jet at physical size, with a separate locator for small screens.
- Scrub the final eight seconds. Show both real time and slow motion, individual fixes and the limits of the final positions.

## Cockpit

[Implemented view](https://learjet60.danroy.uk/#view=flight&cam=cockpit&t=64164.75) · [Viewpoint, geometry and limitations](cockpit.md)

- Offer a forward view from an approximate pilot eye point, an original representation of the Learjet 60 windshield and glare shield, and the same landscape seen outside the aircraft.
- Compare the ground-track reference with the modelled bank. Identify illustrative features and resist inventing cockpit indications, alerts, pilot actions or visibility.
- Link to significant calls and the final seconds. Keep the time, units and available source data accessible on small screens.

## Radio

[Implemented controls in Flight replay](https://learjet60.danroy.uk/#view=flight&cam=cockpit&t=64079) · [Alignment record and limitations](radio.md)

- Check provenance and playback options for public recordings of the Miami Center exchanges.
- Warn about distressing radio communications before first playback, offer a muted replay and remember the choice. Distinguish the radio from the cockpit voice recorder.
- Compare clip cues against the published calls. Preserve the flight clock across the edits and disclose alignment assumptions. Keep pause, seek and replay in sync.
- Test both browser engines and the live Cloudflare deployment.
