# Glossary

## Ambient mode

The full-screen, distraction-free AOD Kaleidoscope presentation. It renders the selected visual state without editor controls.

## Studio

The interactive editor used to select a texture, seed, aperture, symmetry, and animation speed.

## Screen saver service

An Android Dream service that the user can select in system settings for charging or docked use. It is separate from a device manufacturer's lock-screen Always-On Display.

## Visual state

The saved combination of texture, seed, aperture coordinates, symmetry count, motion speed, and display preferences used to render an ambient session.

## Applied state

The visual state saved automatically after a Studio setting changes. Both ambient modes read this state when they begin.

## Custom texture

A user-selected image copied into the application's private storage, normalized for the renderer, and available to both the Studio and ambient modes across launches.

## OLED protection

The slow positional drift and lower-brightness treatment used in ambient mode to reduce the risk of persistent image retention.

## Ambient preview

The in-app, full-screen version of ambient mode. It starts from the Studio, keeps the display awake, and returns to the Studio when tapped.

## Canonical web bundle

The Studio and ambient-renderer files maintained in the public web repository. The Android project carries a synchronized, versioned copy in its application assets for offline use.
