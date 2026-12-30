# Rutina (Workout planner)

A workout app and widget for [Scripting](https://scripting.fun) (iPhone). The interface is in Spanish.

## Features

- Routines for six goals: tone up, build muscle, lose weight, vertical jump, strength, endurance
- Adapts to your equipment: multi-gym, dumbbells, pull-up bar, bike, treadmill, barbell, bench, bands, kettlebell, rope, box, or nothing at all
- Looks up your multi-gym model online, detects its stations and builds the routine with them
- Uses your weight, height, experience, training days and session length to pick exercises and starting loads
- Logs weight and reps for every set, with a rest timer that also notifies you when the phone is locked; suggests the next load (double progression)
- Live Activity on the lock screen and Dynamic Island: next set, rest countdown and a button to log the set without unlocking
- Optional weekly reminder on your training days; long-press it to see every exercise, sets and load
- Charts for body weight, estimated 1RM per exercise and weekly sets
- Backup: save everything to a file in Files or iCloud Drive and restore it on any phone
- Widgets: medium (today's routine and latest progress) and large (adds a progress chart)

## Installation

1. Create a script called **Rutina** in Scripting and copy all the files from this folder.
2. Run it and answer the four setup steps.
3. Add a Scripting widget to your Home Screen, medium or large, and select this script.

In the large widget, set **Parameter** to `series` to chart weekly sets instead of body weight.

## Files

| File | Contents |
|---|---|
| `index.tsx` | Entry point and tab bar |
| `hoy.tsx`, `sesion.tsx`, `rutinas.tsx`, `progreso.tsx`, `perfil.tsx` | Screens |
| `editor.tsx`, `hoja_ejercicio.tsx`, `ui.tsx` | Shared forms and components |
| `app.tsx`, `datos.ts` | State, storage and progress calculations |
| `ejercicios.ts` | Exercise catalog (edit it to add your own) |
| `motor.ts` | Routine generator and load progression |
| `maquina.ts` | Online multi-gym lookup |
| `widget.tsx` | Home Screen widget |

## Notes

- Everything is stored on the iPhone. The only thing sent out is the multi-gym model you search for.
- Station detection reads public product pages and can be wrong: check the list against your machine. The AI options (photo or model name) are optional and use the provider you set up in Scripting, which may charge you. The photo is sent to that provider.
- Plate-loaded benches ("banca combo") are supported: log only the plates, not the bar.
- Suggested loads are estimates. This is not medical advice.

## Author

[NAO](https://github.com/widiwow)
