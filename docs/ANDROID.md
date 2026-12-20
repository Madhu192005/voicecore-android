# VoiceCore AI for Android

The app packages the two Vite pages locally with Capacitor. Local Demo runs without a network connection. On the assistant screen, open Agent settings, enter the public ElevenLabs agent ID, save, select Live Voice and grant microphone access. The app uses https://localhost internally. Check that the agent permits your test client. Live calls require connectivity and can consume credits. Never enter an API key.

## Build on Windows

Install Node.js 24, JDK 21, and Android Studio with Android SDK Platform 36 and Build Tools 36.0.0. Point ANDROID_HOME at that SDK. In the extracted folder containing package.json run:

    npm ci
    npm run android:apk

The debug APK is written to android/app/build/outputs/apk/debug/app-debug.apk. Install it on a connected test phone with adb install -r followed by the APK path. A manual GitHub Actions workflow also builds a downloadable test APK when you choose to add the changes to your repository.

## Phone checks

Start Local Demo in airplane mode, ask a suggested question, and share the transcript. Restore connectivity, start Live Voice, allow microphone access, ask a question and verify transcription and audible playback. Mute, unmute, end the call and check Android's microphone indicator. Repeat with permission denied, while backgrounding the app, and after restarting it. Verify the agent replies in your chosen language.

## Web

Use the original npm run build or npm run build:pages for the website. Mobile controls are activated by the separate Android build mode.
