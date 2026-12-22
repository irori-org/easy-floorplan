# Editor design notes

For anyone changing the editor. To use it, see the [editor guide](../editor.md).

## Locking

A locked element both stays put and gives up the click to anything unlocked under the pointer.
Without the first, a stray drag still moves the wall; without the second, selecting a window on it
takes an extra click. Locked elements stay selectable because the editor has no layers panel to
unlock them from.

## PDF tracing

The editor uses pdf.js 4.10.38, pinned, and fetches it from jsDelivr on first use so the card stays
a single JS file for HACS. The reader and its worker are checked against fixed SHA-384 hashes
before they run, and only verified source is imported from a blob URL. PDF font evaluation is off.
It needs access to the CDN and permission for blob modules and workers.

## Trace template limits

- Templates stay in memory while their editor exists. Deleting a floor releases its template.
  Cleanup when the editor closes is deferred, because Home Assistant can move the editor to another
  parent while it is open.
- Not done yet: drawing reference walls in the same style, using the remembered thickness for
  room-outline walls, an image-size fallback, and caching parsed PDFs between page changes.
