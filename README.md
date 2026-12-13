# EchoForge

**Turn your favorite videos into interactive listening exercises.**

EchoForge is a desktop application for learning languages through dictation.

Practice listening with your favorite movies, TV shows, anime, or educational videos. Listen to each dialogue, type what you hear, and receive instant feedback.

No accounts, subscriptions, or internet connection required.

---

## How to Use

### 1. Prepare Your Video and Subtitles

Place your video and its SRT subtitle file in the same folder.

Make sure both files have the same name.

```text
Videos/
├── Episode 01.mp4
├── Episode 01.srt
├── Episode 02.mp4
├── Episode 02.srt
├── Episode 03.mp4
└── Episode 03.srt
```

EchoForge automatically finds and loads the matching subtitle file.

### 2. Open a Video

Click **Open Video** or simply drag and drop a video into EchoForge.

The first dialogue will automatically begin playing.

### 3. Listen and Type

Listen carefully and type what you hear.

- Subtitles are hidden by default.
- Incorrect input is highlighted immediately.
- The correct subtitle appears when you make a mistake.
- The subtitle becomes hidden again when you fix your mistake.
- Once you complete the sentence correctly, the next dialogue plays automatically.

You can replay the current dialogue as many times as you need.

If you cannot understand a dialogue, click **Show Answer**.

### 4. Keep Going

Continue listening and typing until you finish the video.

Use the previous and next video buttons to move between episodes without manually opening each file.

---

## Features

### Interactive Dictation

- Automatic dialogue-by-dialogue playback
- Real-time spelling and input validation
- Automatic subtitle reveal when mistakes are detected
- Automatic subtitle concealment when mistakes are corrected
- Automatic progression to the next dialogue
- Manual answer reveal
- Unlimited dialogue replay
- Multiline subtitle support
- Learning progress indicator

### Flexible Answer Checking

Focus on listening rather than formatting.

EchoForge ignores:

- Capitalization
- Punctuation
- Line breaks
- Common interjections such as "oh", "ah", "uh", "um", and "whoa"

For example, if the original dialogue is:

> Oh, I don't know!

You can simply type:

> i dont know

Subtitles containing only ignored interjections are automatically skipped.

### Video Player

- Drag-and-drop video loading
- Automatic SRT subtitle detection
- Adjustable playback speed
- Adjustable volume
- Previous and next dialogue navigation
- Previous and next video navigation
- Natural filename sorting
- Semi-transparent playback controls
- Hover-activated playback controls and seek bar

### Customizable Settings

Adjust how each dialogue is played to suit your learning preferences.

- Start padding
- End padding
- Automatic settings saving
- Restore default settings

---

## Keyboard Shortcuts

Control your learning session without taking your hands off the keyboard.

| Shortcut | Action |
| --- | --- |
| `Ctrl + Left` | Previous dialogue |
| `Ctrl + Right` | Next dialogue |
| `Ctrl + Up` | Replay current dialogue |
| `Ctrl + Space` | Play / Pause |
| `Ctrl + Enter` | Show answer |
| `Ctrl + Shift + Left` | Previous video |
| `Ctrl + Shift + Right` | Next video |
| `Esc` | Clear current input |

---

## Playback Settings

Sometimes subtitle timestamps do not perfectly match the actual dialogue.

Playback padding allows you to extend the playback range without editing the original subtitle file.

| Setting | Default | Range |
| --- | ---: | ---: |
| Start padding | 0.0 seconds | 0–10 seconds |
| End padding | 0.7 seconds | 0–10 seconds |

- Increase **Start padding** if the beginning of a dialogue is cut off.
- Increase **End padding** if the end of a dialogue is cut off.

Your settings are automatically saved.

---

## Supported File Formats

### Video

- MP4
- WebM
- M4V
- MOV
- MKV

MP4 is recommended for better compatibility.

Actual playback compatibility depends on the video and audio codecs supported by Electron and Chromium.

### Subtitles

- SRT (SubRip Subtitle)

Make sure your subtitles match the spoken dialogue.

---

## Frequently Asked Questions

### Why are my subtitles not loading?

Make sure the video and subtitle files:

- Are located in the same folder.
- Have exactly the same filename, excluding the extension.
- Use the SRT subtitle format.

For example:

```text
Movie.mp4
Movie.srt
```

### Do I need to type punctuation and capital letters?

No. Capitalization, punctuation, and line breaks are ignored when checking your answers.

### Do I need to type interjections?

Common interjections such as "oh", "uh", "ah", and "um" are ignored.

Dialogues consisting entirely of ignored interjections are automatically skipped.

### What if I cannot understand a dialogue?

Press `Ctrl + Up` to replay the dialogue.

You can also reduce the playback speed or press `Ctrl + Enter` to reveal the answer.

### Why is part of the dialogue cut off?

Open **Settings** and increase the start or end padding.

This extends the playback range without changing your subtitle file.

### Why won't my video play?

The video may contain an unsupported video or audio codec.

Try converting it to MP4 using H.264 video and AAC audio.

### Can I use EchoForge offline?

Yes. EchoForge processes your videos, subtitles, and dictation input locally.

Its core functionality does not require an internet connection.

### Can I use EchoForge to learn languages other than English?

Yes. You can use videos and SRT subtitles in other languages.

However, the current answer-checking and interjection-filtering features are primarily designed for English.

---

## Installation and Development

### Requirements

- Node.js
- npm

### Install Dependencies

Clone or download this repository, open a terminal in the project folder, and run:

```bash
npm install
```

### Run EchoForge

```bash
npm run dev
```

### Build

```bash
npm run build
```

### Type Checking

```bash
npm run typecheck
```

### Code Formatting

```bash
npm run format
```

---

## Technology Stack

- Electron
- React
- TypeScript
- Vite
- Electron Vite
- Node.js
- HTML5 Video
- CSS

---

## Privacy

Your videos, subtitles, and dictation input are processed locally on your computer.

EchoForge does not require external APIs or cloud services for its core functionality.

---

## Project Status

EchoForge is currently under active development.

Features, playback behavior, and the user interface may change as the project evolves.

---

## Philosophy

Watching videos is enjoyable, but simply watching is not always enough to improve your listening skills.

EchoForge transforms passive watching into active listening practice through a simple learning cycle:

**Listen → Recall → Type → Correct → Repeat**

Learn with content you actually enjoy, at your own pace.

**Your videos. Your pace. Your progress.**