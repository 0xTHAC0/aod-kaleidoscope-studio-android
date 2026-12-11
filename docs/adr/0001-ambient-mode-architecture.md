# ADR 0001: Provide ambient mode through an in-app view and Android screen saver service

## Status

Accepted

## Context

The studio needs an ambient, screen-saver-like presentation on a Samsung phone. A third-party Android application cannot replace the manufacturer's lock-screen Always-On Display. Android does provide a selectable screen saver (Dream) for charging and docked devices.

## Decision

Implement one shared visual-state model and renderer, surfaced in two places:

1. An in-app full-screen ambient mode launched from the Studio.
2. An Android Dream service, selectable in Android system screen-saver settings for charging or docked use.

Both modes target the Samsung phone in portrait first. Ambient mode displays the kaleidoscope, clock, and subtle battery state; editor controls and source-inspector telemetry stay in the Studio.

The Studio automatically persists the applied visual state, including a selected custom texture stored privately by the app. Ambient mode uses OLED protection: a slow position drift and a dimmer palette. The in-app ambient view stays awake and exits to the Studio on tap. The Dream relies on Android's standard charging/dock activation.

The Studio provides two explicit actions: start an immediate ambient preview, and open Android's screen-saver settings. Watch preview work is deferred to a later release so the first release finishes the phone ambient and Dream experience.

The public web repository remains the canonical source for the Studio and ambient renderer. The private Android repository owns the native integration and bundles a synchronized copy of the renderer for offline APKs.

## Consequences

The app does not request or imply control of Samsung's lock-screen AOD. Users configure the system screen saver themselves. A shared renderer keeps the in-app and Dream appearances consistent while allowing platform-specific lifecycle handling.
