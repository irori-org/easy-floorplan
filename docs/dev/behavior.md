# Behaviour design notes

Why some behaviour works the way it does, for anyone changing the code. To use it, see the
[behaviour guide](../behavior.md).

## Dead spaces

The regions are worked out from the walls and openings on every render and nothing is stored. Only
closed rings of wall are candidates, so the feature can miss a space but never hatches a room left
open. It is off by default because a plan drawn without doors would be hatched from end to end.

## Locks

`jammed` reads like `unavailable`: the bolt is neither thrown nor withdrawn, so `invert` must not
turn it into an open door. A tap never moves a lock, for the same reason a tap never moves a shutter
motor. A lock reports no position, so the door is fully open or fully shut.

## Furniture actions

- A piece is inert unless an action could run. `more-info` without an entity, `navigate` without a
  path, a service call without a service and `none` all count as nothing to do. Hold and double-tap
  timers are then never started, so a tap does not wait for a hold that cannot fire.
- A `tap_action` that cannot run still replaces `goToFloor`, as `none` does.
- The icon is a button with a tab stop only when it has a tap action or a floor destination. A
  hold-only or double-tap-only icon is named but has no button role.
- Its accessible name is the destination floor, or else the entity of the first gesture that can
  run: tap, then hold, then double-tap. Without either, it is the symbol's name.
- The icon is 34 px across under `overlayScale: fixed` and 34 canvas units under `plan`. Room zoom
  does not enlarge it.
- `{ floor: <id> }` is an object so a floor whose id is `up` or `main` is not read as a direction.

## Colors for on and off

`inactiveColor` uses the same domain table that decides whether a device is drawn as on. An offline
entity is not active either, so it is left out on purpose; otherwise it would show the same strong
"shut" as a device that really is shut. An opening is asked whether it is *drawn* shut, not whether
its sensor is quiet.
