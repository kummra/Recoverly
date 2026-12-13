# Saiyam link board: wiring and setup

The Saiyam band has two ESP32 boards. The **main board** runs the PictoBlox project
(buttons, lights, buzzer, motor, pulse sensor, MQ-3, lock). The **link board** runs
`saiyam_link.ino` from the Arduino IDE. It has the GPS and the Wi-Fi, and it is the only
part that talks to Recoverly.

## Connections

| From | To | Why |
|---|---|---|
| Main board GPIO 18 | Link board GPIO 27 | the pulse wire |
| Main board GND | Link board GND | **both boards must share ground** or the pulses are noise |
| NEO-6M VCC | Link board 3V3 | |
| NEO-6M GND | Link board GND | |
| NEO-6M TX | Link board GPIO 16 | GPS data in |
| NEO-6M RX | Link board GPIO 17 | |

## Pulse codes (the PictoBlox side)

To send an event, the main board sets GPIO 18 HIGH for 0.2 s and LOW for 0.2 s, once per
pulse, then waits at least 1.5 s before the next event.

| Pulses | Event | Sent when |
|---|---|---|
| 1 | `sos` | SOS held for 2 seconds (panic press). A normal craving SOS sends nothing |
| 2 | `help` | Help button |
| 3 | `breath_clear` | breath check below the threshold |
| 4 | `breath_high` | breath check above the threshold |
| 5 | `tamper` | the strap's tamper loop reads LOW |
| 6 | `safe` | the wearer answers "I'm OK now" after an SOS |

These numbers are also in `src/lib/band.ts`, and a test fails if the two disagree.

## Link the band to an account

1. Sign in to Recoverly and open **Settings → Saiyam band**.
2. Tick the box that you understand what the band sends, name the band, and press **Link a band**.
3. Copy the **device ID** and **device token** into `DEVICE_ID` and `DEVICE_TOKEN`. The token is
   shown only once. If you lose it, remove the band and link it again.
4. Put your phone hotspot's name and password in `WIFI_NAME` and `WIFI_PASS`, and upload.
5. Press SOS on the band. Within a few seconds it appears under **Recent band events** in Settings
   (press **Refresh**).

## Telegram (optional)

Only if the wearer agrees. Make a bot with @BotFather, have the trusted person send it a message,
find their chat ID, and fill `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID`. Set `SHARE_LOCATION`
to `true` only if the wearer also agreed to share where they are. Telegram gets a message for
`sos`, `help`, `breath_high`, `tamper` and `safe`, never for `breath_clear`.

## What it is not

- The breath check is an **estimate** from an MQ-3, not a blood-alcohol measurement. Recoverly
  stores only "clear" or "high", never a number.
- SOS does **not** call emergency services. If anyone is in danger, call **112**.
- Recoverly never receives a location. A map link goes only to Telegram, and only with
  `SHARE_LOCATION` on.
