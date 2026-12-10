# Store screenshot plan (GYM-247)

DRAFT, 2026-12-09. The script is `gymbro/scripts/store-shots.py` (Playwright, the same style as the check scripts). It sets a CSS viewport and a device scale so each picture is the store's exact pixel size, hides the test-only buttons, saves PNG with no transparency, and checks the size, the colour mode, the screen showing and no sideways scroll.

## Sizes (checked 2026-12-09 in App Store Connect Help and Play Console Help; re-check before upload)

| Target | Store slot | CSS viewport x scale | Pixels | Layout the app uses |
|---|---|---|---|---|
| `ios-6.9` | iPhone 6.9 inch (main iPhone slot) | 440 x 956 x 3 | 1320 x 2868 | phone |
| `ios-6.5` | iPhone 6.5 inch (only if 6.9 is not given) | 414 x 896 x 3 | 1242 x 2688 | phone |
| `ipad-13` | iPad 13 inch (required if the app runs on iPad) | 1032 x 1376 x 2 | 2064 x 2752 | computer (1024 and up), as a real 13 inch iPad shows it |
| `play-phone` | Google Play phone | 360 x 640 x 3 | 1080 x 1920 | phone |
| `play-tablet-7` | Google Play 7 inch tablet | 600 x 960 x 2 | 1200 x 1920 | tablet |
| `play-tablet-10` | Google Play 10 inch tablet | 800 x 1280 x 2 | 1600 x 2560 | tablet |

Apple: up to 10 per size, PNG or JPEG, no alpha. Play: 2 to 8 per device type, 9:16 here, PNG or JPEG.

## The eight pictures, in store order

| # | id | Screen | Caption idea (for the designed frame, Ryan rewrites) |
|---|---|---|---|
| 1 | `home` | 3 Home, muscle group tiles | Every muscle group, every exercise, in 3D |
| 2 | `player` | 5 exercise page, 3D player with muscles lit | See the muscles that do the work |
| 3 | `pick` | 4 Pick exercises, Chest list with stills | Pick today's exercises in a few taps |
| 4 | `workout` | 5 Workout, sets and reps | Log sets in a couple of taps |
| 5 | `stats` | 6 Stats (Pro) | Watch your numbers move |
| 6 | `leaderboard` | 7 Leaderboard (Pro) | Compete with friends, opt in only |
| 7 | `coach` | 10 AI coach (Pro) | A coach that knows your logs |
| 8 | `profile` | 9 Profile, photos and body weight | Private progress photos |

The script names each file `<target>-<number>-<id>.png` in this order.

## How to run

```
cd gymbro
flock -o /tmp/gym-heavy.lock env EXPO_PUBLIC_TEST_BUILD=1 npx expo export -p web --clear
nohup node node_modules/expo/bin/cli serve --port 8890 > /tmp/serve-8890.log 2>&1 &
GYM_BASE=http://localhost:8890 flock -o /tmp/gym-heavy.lock python3 scripts/store-shots.py --out /tmp/store-shots
pkill -f "serve --port 8890"
```

## Before the real upload (waits on Ryan)
1. The app name and icon (they show on Sign in and in the frame).
2. Final pictures from a release build with the server on, signed in to a demo account with believable data (not stand-in data, and no real person's photos without written permission). The test build is fine for DRAFT pictures only.
3. Progress photos in picture 8: use a model who agreed in writing, or show the empty state.
4. Captions and frames: designed outside the app (not built here). Apple allows captions; no claims beyond `listing.md`.
5. Android pictures should ideally come from the native app on a device or emulator once the store build exists (MVP item 8). The web pictures show the same screens, but the stores ask for pictures of the app as it runs on that device.
