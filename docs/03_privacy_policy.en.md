# Location Tracker Privacy Policy

This is an English translation of the [Korean privacy policy](03_개인정보처리방침.md).

- Effective date: December 29, 2026
- App name: Location Tracker (Android). The Korean name is 위치트래커
- Developer: shininghyunho

Location Tracker records where you stayed and for how long, and shows it to you. There is no sign-up, and the developer does not run a server that collects location history. The developer cannot see your location history.

## 1. Information stored on your phone

| Information | When it is saved | What it is used for |
|---|---|---|
| Location (latitude and longitude), accuracy, time, and your phone's time zone | About once a minute while recording is on. **This continues even when the app is closed or not in use** | Showing your route, finding the places you stayed, home screen widgets |
| Location of each stay, start and end times, and place names you enter | When you stay somewhere or name a place | Timeline, statistics, search, home screen widgets |
| Records read from a Google Timeline file | When you choose a file and import it | Continuing from your earlier history |
| Recent searches, display settings, and recent error logs | When you use those features or an error occurs | Providing app features, problem reports |

This information is kept in storage that belongs to the app, and other apps cannot read it. The record files are not separately encrypted.

If you add a home screen widget, the names of your current and previous places and when and how long you were there appear on your home screen. Anyone who can see your phone screen can see them without opening the app. If you remove the widget from your home screen, they no longer appear.

Location recording starts only after you turn it on, and you can turn it off in the app at any time. You can revoke the location permission in your phone's settings.

## 2. Information sent from your phone

All requests below are sent over an encrypted connection (HTTPS). Because of how internet requests work, the recipient can also see your IP address.

| Recipient | When | What is sent | Purpose |
|---|---|---|---|
| OpenStreetMap | When you view the map | The numbers of the map tiles for the area on screen, the app name, phone model, and Android version | Downloading map images |
| Kakao | When you tap “Suggest nearby places” | The latitude and longitude of that place | Finding names of nearby places |
| Cloudflare, GitHub | When you submit a problem report | Problem type, what you wrote, images you chose, app version, phone manufacturer, model and OS version, and recent error logs | Investigating and fixing problems |
| GitHub | When an app downloaded from GitHub checks for or downloads an update. Apps installed from Google Play do not do this | No location history is sent | Updating the app |

- **Problem reports are public on GitHub, and anyone can see them.** You can check what will be sent before you submit. Coordinates, place names, and visit times are not added automatically. Please do not include your name or home address.
- Only the images you choose are sent with a problem report. The location and time stored in the photo file are removed before sending. Maps or place names visible in the image are not removed.
- Problem reports pass through a relay server that runs on Cloudflare. To prevent repeated submissions, it counts submissions by IP address. The IP address is not included in the public report.
- How each recipient handles information is governed by its own privacy policy.
- The app contains no ads or analytics tools, and your information is not sold.

### Google location services

The app gets your current location through Google Play services on Android. Information handled by Google is governed by your phone's location settings and Google's privacy policy.

### Android automatic backup

Your location history and stays are excluded from backup to your Google Account. If Google backup is turned on, your recent searches, display settings, and recent error logs may be backed up to your Google Account. The developer cannot see this backup, and you can turn it off in your phone's backup settings.

If you transfer data directly to a new phone, your location history may also be transferred on Android 12 or later.

### Export

When you tap Export, the app creates a file containing all your records. The file is sent only to the app or storage you choose.

## 3. Retention and deletion

- Records are kept on your phone with no time limit. If you set a storage limit, the oldest coordinates are deleted first.
- For stays of one hour or longer, all but some of the coordinates are deleted automatically after 7 days.
- If you delete a stay in the app, it disappears from the screen and statistics, but it remains in the data on your phone, marked as deleted.
- **To delete all records**, clear Location Tracker's storage data in your phone's settings or uninstall the app. Google Account backups and files you exported must be deleted separately.
- Problem reports you submitted stay on GitHub. To have one deleted, contact us using the details below. Even after a report is deleted, its images may still be visible to anyone who knows the image address.

## 4. Contact

- Email: shininghyunho@gmail.com
- GitHub: https://github.com/shininghyunho/location-tracker/issues (this is public, so please do not include personal information)

## 5. Changes

If this policy changes, this document will be updated with a new effective date. Earlier versions are available in this repository's change history.
