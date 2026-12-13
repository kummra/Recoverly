/*
  Saiyam link board: connects the Saiyam band to the Recoverly app.

  The band's main ESP32 runs PictoBlox and has no internet of its own. When something
  happens, it pulses one wire a set number of times. This second ESP32 counts the pulses,
  sends the event to Recoverly (https://recoverly.co.in/api/device/event) with this band's
  device token, and, only if you set it up below, messages the trusted person on Telegram.

  Pulse codes (must match the PictoBlox blocks and src/lib/band.ts):
    1 pulse  = sos          (SOS held for 2 seconds; a normal craving SOS sends nothing)
    2 pulses = help         (Help button)
    3 pulses = breath_clear (breath check came back low)
    4 pulses = breath_high  (breath check came back high: an estimate, not a measurement)
    5 pulses = tamper       (the strap's tamper loop was broken)
    6 pulses = safe         ("I'm OK now", answered after an SOS)

  What goes where:
    - Recoverly gets only the kind of event. Never a location or a sensor number.
    - Telegram gets a message, plus a map link ONLY if SHARE_LOCATION is true. Leave the
      Telegram settings empty and nothing is sent there at all.

  Libraries (Arduino IDE > Library Manager): TinyGPSPlus.
  Board (Boards Manager): "esp32" by Espressif, then pick "ESP32 Dev Module".
*/

#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <TinyGPSPlus.h>

// ---- Fill these in -------------------------------------------------------
const char* WIFI_NAME = "your-hotspot-name";
const char* WIFI_PASS = "your-hotspot-password";

// From Recoverly: Settings > Saiyam band > Link a band. Shown once only.
const char* DEVICE_ID    = "paste-device-id";
const char* DEVICE_TOKEN = "paste-device-token";

// Optional. Leave both empty to send nothing to Telegram.
const String TELEGRAM_BOT_TOKEN = "";
const String TELEGRAM_CHAT_ID   = "";
// Only true if the wearer agreed to share their location with the trusted person.
const bool SHARE_LOCATION = false;
// --------------------------------------------------------------------------

const char* RECOVERLY_URL = "https://recoverly.co.in/api/device/event";

const int LINK_PIN = 27;              // from the main board's GPIO 18 (shared GND!)
const unsigned long MIN_HIGH_MS = 40; // shorter blips are noise
const unsigned long END_GAP_MS = 1000;// this long LOW ends a code

TinyGPSPlus gps;
HardwareSerial gpsSerial(2);          // NEO-6M: TX -> GPIO16, RX -> GPIO17

// Pulse counting
bool wasHigh = false;
unsigned long highStart = 0;
unsigned long lastFall = 0;
int pulses = 0;

// Events waiting to be sent (kept if Wi-Fi is down)
const int QUEUE_SIZE = 8;
String queue[QUEUE_SIZE];
int queued = 0;
unsigned long lastTry = 0;

const char* eventForPulses(int count) {
  switch (count) {
    case 1: return "sos";
    case 2: return "help";
    case 3: return "breath_clear";
    case 4: return "breath_high";
    case 5: return "tamper";
    case 6: return "safe";
    default: return "";
  }
}

String urlEncode(const String& s) {
  String out;
  const char* hex = "0123456789ABCDEF";
  for (size_t i = 0; i < s.length(); i++) {
    char c = s[i];
    if (isalnum((unsigned char)c) || c == '-' || c == '_' || c == '.' || c == '~') {
      out += c;
    } else {
      out += '%';
      out += hex[(c >> 4) & 0xF];
      out += hex[c & 0xF];
    }
  }
  return out;
}

// Returns true when Recoverly saved the event (or refused it for good, so it is not retried forever).
bool sendToRecoverly(const String& event) {
  if (WiFi.status() != WL_CONNECTED) return false;
  WiFiClientSecure client;
  client.setInsecure();  // simple for a prototype; the device token is the real check
  HTTPClient http;
  if (!http.begin(client, RECOVERLY_URL)) return false;
  http.addHeader("Content-Type", "application/json");
  http.addHeader("x-device-id", DEVICE_ID);
  http.addHeader("Authorization", String("Bearer ") + DEVICE_TOKEN);
  int code = http.POST("{\"event\":\"" + event + "\"}");
  http.end();
  Serial.printf("Recoverly %s -> %d\n", event.c_str(), code);
  if (code == 200) return true;
  if (code == 400 || code == 401) {
    Serial.println("Recoverly refused it. Check DEVICE_ID and DEVICE_TOKEN.");
    return true;  // retrying will not help
  }
  return false;   // 429, 500 or no connection: try again later
}

void sendToTelegram(const String& event) {
  if (TELEGRAM_BOT_TOKEN.length() == 0 || TELEGRAM_CHAT_ID.length() == 0) return;
  if (WiFi.status() != WL_CONNECTED) return;

  String text;
  if (event == "sos") text = "Saiyam: SOS pressed. Please check on them now.";
  else if (event == "help") text = "Saiyam: they asked for help. Please get in touch.";
  else if (event == "breath_high") text = "Saiyam: a breath check came back high (an estimate). Please check in kindly.";
  else if (event == "tamper") text = "Saiyam: the band's strap was opened or cut.";
  else if (event == "safe") text = "Saiyam: they say they are OK now.";
  else return;  // breath_clear is not sent to anyone

  if (SHARE_LOCATION) {
    if (gps.location.isValid()) {
      text += " Location: https://maps.google.com/?q=" + String(gps.location.lat(), 6) + "," + String(gps.location.lng(), 6);
    } else {
      text += " No GPS fix yet.";
    }
  }
  text += " If anyone is in danger, call 112.";

  WiFiClientSecure client;
  client.setInsecure();
  HTTPClient http;
  if (!http.begin(client, "https://api.telegram.org/bot" + TELEGRAM_BOT_TOKEN + "/sendMessage")) return;
  http.addHeader("Content-Type", "application/x-www-form-urlencoded");
  int code = http.POST("chat_id=" + TELEGRAM_CHAT_ID + "&text=" + urlEncode(text));
  http.end();
  Serial.printf("Telegram %s -> %d\n", event.c_str(), code);
}

void enqueue(const String& event) {
  if (queued == QUEUE_SIZE) {             // full: drop the oldest
    for (int i = 1; i < QUEUE_SIZE; i++) queue[i - 1] = queue[i];
    queued--;
  }
  queue[queued++] = event;
}

void flushQueue() {
  while (queued > 0) {
    if (!sendToRecoverly(queue[0])) return;
    for (int i = 1; i < queued; i++) queue[i - 1] = queue[i];
    queued--;
  }
}

void handleEvent(int count) {
  String event = eventForPulses(count);
  if (event.length() == 0) {
    Serial.printf("Ignored %d pulses\n", count);
    return;
  }
  Serial.println("Event: " + event);
  sendToTelegram(event);  // the trusted person first: it matters more than the record
  enqueue(event);
  flushQueue();
}

void setup() {
  Serial.begin(115200);
  gpsSerial.begin(9600, SERIAL_8N1, 16, 17);
  pinMode(LINK_PIN, INPUT_PULLDOWN);
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_NAME, WIFI_PASS);
  Serial.println("Saiyam link board ready");
}

void loop() {
  while (gpsSerial.available()) gps.encode(gpsSerial.read());

  unsigned long now = millis();
  bool high = digitalRead(LINK_PIN) == HIGH;

  if (high && !wasHigh) highStart = now;
  if (!high && wasHigh) {
    if (now - highStart >= MIN_HIGH_MS) {
      pulses++;
      lastFall = now;
    }
  }
  wasHigh = high;

  if (pulses > 0 && !high && now - lastFall >= END_GAP_MS) {
    handleEvent(pulses);
    pulses = 0;
  }

  // Retry anything that could not be sent, every 10 seconds.
  if (queued > 0 && now - lastTry >= 10000) {
    lastTry = now;
    if (WiFi.status() != WL_CONNECTED) WiFi.reconnect();
    flushQueue();
  }
}
