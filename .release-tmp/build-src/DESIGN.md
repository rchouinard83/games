# Alien Bowling — Glow Bowl Lane
What the finished result is and how it should behave, in plain sentences. A short section per main part.

## Scope
All work is confined to the `AlienBowling` folder. No other game folders are changed. The lane is added using the game's existing HTML and Orbit JS files, with no new framework or build tooling.

## Glow Bowl Lane
A new lane option is available in every stage of Alien Bowling, alongside the existing lanes. Selecting it changes only the lane's appearance and lighting; the same bowling, scoring, pin, and ball physics, controls, and stage progression apply. The lane itself has a dark, neon look with glowing blue lighting along the lane surface and gutters, instead of the normal lane finish.

## Balls and Pins
Every ball already available in the game can be used on the Glow Bowl lane. On this lane, each ball renders with a neon glow in its own color, with a bright highlight and halo. Pins on this lane also glow with a neon outline and blue-tinted emissive light, so they remain clearly readable against the dark lane. Off the Glow Bowl lane, balls and pins keep their current appearance.

## Blue Lighting
The Glow Bowl lane uses blue lighting as its key light source. Ambient light is dimmed and cool-toned, the lane is lit from blue lane strips and a blue overhead glow, and shadows stay readable so ball and pin positions are not lost in the dark.

## Stages
Glow Bowl is present in each stage, selectable the same way in each one, and persists as an option when moving between stages. A stage's other features, pin setups, and scoring are unchanged whether Glow Bowl is selected or not.
