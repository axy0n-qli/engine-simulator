# Engine Simulator

Browser-based engine simulator with real engine sounds, manual and automatic gearbox, realistic clutch and stalling, and touch controls. English / French.

## Run

Open `index.html` in your browser, or use the local server (Node.js 18+):

```bash
npm start
```

Then open <http://localhost:5173>. Use `npm run lan` to reach it from a phone on the same network.

## Starting

Switch the ignition on, then hold the starter until the engine fires. A cold engine takes longer; holding too long burns the starter, which Reset repairs. Cutting the ignition while rolling in gear leaves only the gearbox audible; switching it back on restarts it.

## Modes

- **Simulation** (default): clutch, cold engine, starter wear and mechanical damage.
- **Arcade** (`V`): no clutch, nothing breaks, and the starter fires in 2 seconds.

## Damage

- Downshifting too early over-revs the engine: it loses power, then blows.
- On the H-pattern cars with manual clutch, shifting without the clutch grinds and eventually breaks the gearbox, unless the revs match.
- Slipping the clutch hard with the throttle open overheats it; after about 7 seconds of continuous slip it starts to wear.
- A destroyed clutch behaves like a pedal held down: the engine revs but no power reaches the wheels.
- The engine starts cold (15–20 °C): it takes longer to start, and revving it hard before 60 °C can seize it or jam the valves, sooner on the more fragile engines.
- Reset repairs the car.

## Controls

| Action | Keys |
| --- | --- |
| Ignition and injection | `I` |
| Electric starter (hold) | `E` |
| Throttle | `Z`, `W` or `↑` |
| Brake | `S` or `↓` |
| Clutch | `C` or `Shift` |
| Shift down / up | `Q`, `A`, `←` / `D`, `→` |
| Neutral | `N` |
| Manual / automatic gearbox | `T` |
| Manual / automatic clutch | `B` |
| Change car | `1` to `5` |
| Language | `L` |
| Mute / reset / help | `M` / `R` / `H` |

With the clutch key, releasing is instant: at a standstill without revs the engine stalls. On a phone, use the on-screen buttons; slide down on the clutch pedal to release it gradually.
