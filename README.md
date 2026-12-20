<div align="center">

# 🎙️ Echo Base AI

### Your laptop has problems. Let's talk about it.

An intelligent multilingual voice assistant for Windows laptop
troubleshooting, available on Android and the web.

![Version](https://img.shields.io/badge/Version-1.0.0-6366F1?style=for-the-badge)
![Platform](https://img.shields.io/badge/Android-3DDC84?style=for-the-badge&logo=android&logoColor=white)
![Tests](https://img.shields.io/badge/Tests-111_Passed-success?style=for-the-badge)

[📱 Download APK](https://github.com/Madhu192005/voicecore-android/releases) · [🌐 Web Version](https://madhu192005.github.io/voice-core/)

</div>

---

## 💡 Problem Statement

Laptop troubleshooting can be difficult, especially when users 
are unfamiliar with technical terminology or language barriers.

Echo Base AI simplifies technical support through multilingual
voice conversations, knowledge-based answers and shareable
support messages.

## 🛠️ Tech Stack

<div align="center">

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)

![Capacitor](https://img.shields.io/badge/Capacitor-119EFF?style=for-the-badge&logo=capacitor&logoColor=white)
![Java](https://img.shields.io/badge/Java-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white)
![ElevenLabs](https://img.shields.io/badge/ElevenLabs-000000?style=for-the-badge&logo=elevenlabs&logoColor=white)
![Web Audio](https://img.shields.io/badge/Web_Audio_API-7C3AED?style=for-the-badge)

![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-2EAD33?style=for-the-badge&logo=playwright&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-2088FF?style=for-the-badge&logo=githubactions&logoColor=white)

</div>

## ✨ Features

- 🎙️ Real-time AI voice conversations
- 🌏 English, Tamil, Hindi and Hinglish support
- 🧠 Knowledge-based AI responses with RAG
- 💬 Live transcripts and conversation memory
- 🗣️ Custom voice preferences
- 📝 Editable technician support messages
- 📤 Native Android sharing
- 📴 Offline Local Demo
- 💾 Optional conversation history
- 🎵 Animated logo and waveform startup
- 🔓 No sign-in required

## 🔄 How It Works

```mermaid
flowchart TD
    A["😫 Oh no! My laptop is broken!"] --> B["📱 Open Echo Base AI"]
    B --> C{"Internet available?"}

    C -->|Yes| D["🎙️ Talk to Echo"]
    C -->|No| E["📴 Local Demo"]

    D --> F["👂 AI listens"]
    F --> G["🧠 Understands the problem"]
    G --> H["📚 Searches knowledge base"]
    H --> I["🗣️ Speaks a helpful reply"]

    E --> J["💬 Offline sample response"]

    I --> K{"Problem solved?"}
    J --> K

    K -->|Yes!| L["🥳 Happy user, happy laptop"]
    K -->|Still stuck| M["📝 Draft support message"]
    M --> N["📤 Share with technician"]

    style A fill:#7f1d1d,color:#fff
    style B fill:#4338ca,color:#fff
    style G fill:#7c3aed,color:#fff
    style H fill:#0369a1,color:#fff
    style L fill:#15803d,color:#fff
    style N fill:#0e7490,color:#fff
```

## 🏗️ Architecture

```mermaid
flowchart TD
    U["👤 User"] --> UI["📱 Echo Base AI Interface"]
    UI --> V["🎙️ ElevenLabs Voice Agent"]
    V --> STT["Speech Recognition"]
    STT --> LLM["AI Language Model"]
    LLM <--> KB[("📚 Knowledge Base")]
    LLM --> TTS["Text to Speech"]
    TTS --> UI

    UI --> S[("💾 Local Storage")]
    UI --> C["⚡ Capacitor"]
    C --> A["🤖 Android Native Features"]
```

## 📂 Project Structure

```text
echo-base-ai/
├── android/           # Native Android application
├── assets/            # Images and branding
├── css/               # Styling and animations
├── js/                # Application and voice logic
├── knowledge-base/    # Support references
├── tests/             # Unit testing
├── e2e/               # Browser testing
├── docs/              # Documentation
├── index.html         # Home page
├── assistant.html     # AI assistant
├── capacitor.config.json
└── package.json
```

## 🚀 Getting Started

### Clone the repository

```bash
git clone https://github.com/Madhu192005/voicecore-android.git
cd voicecore-android
npm ci
npm run dev
```

### Build Android APK

Requires a compatible JDK and Android SDK.
Supply the public ElevenLabs agent ID through the build environment
to enable Live Voice by default.

```bash
npm run android:apk
```

## 🧪 Testing

| Test | Result |
|------|--------|
| Unit Tests | 84/84 ✅ |
| Browser Tests | 27/27 ✅ |
| Android Build | Passed ✅ |
| Physical Android 13 Testing | Passed ✅ |
| Offline Support Drafting | Passed ✅ |
| Live Voice | Passed ✅ |
| Native Android Sharing | Passed ✅ |

## 🔒 Privacy

Local Demo and support-message drafting work offline.
Live Voice requires internet access and uses ElevenLabs.
Conversation history is optional.

The Android download is a debug-signed APK for sideload testing.

---

<div align="center">

### Built with ☕, curiosity and a little bit of AI.

**Developed by [Madhu Sudhanan](https://github.com/Madhu192005)**

⭐ If you find this project interesting, give it a star!

</div>
