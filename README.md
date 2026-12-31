# ⌨️ JS Typing Trainer

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen?style=flat-square)
![No build step](https://img.shields.io/badge/build-not_needed-lightgrey?style=flat-square)
![Languages](https://img.shields.io/badge/UI-UZ%20%7C%20RU%20%7C%20EN-blue?style=flat-square)
![License](https://img.shields.io/badge/license-MIT-green?style=flat-square)

**JS Typing Trainer** teaches **ten-finger touch typing** in the browser, on two keyboards: **Latin (QWERTY)** and **Cyrillic (Russian ЙЦУКЕН)**. While you type, the next key lights up on an on-screen keyboard and a pair of drawn hands shows which finger should press it. Every lesson ends with your speed, accuracy, errors and time, plus up to three stars, and 85% accuracy unlocks the next lesson. It is plain **HTML, CSS and JavaScript**: no framework, no build step, no server code, and it even runs straight from disk.

▶️ **Play it live:** [itfast.uz/games/latin](https://itfast.uz/games/latin)

![Latin lesson with keyboard and finger hints](./screenshots/lesson-typing.png)

## 📑 Table of Contents

- [Features](#-features)
- [Screenshots](#-screenshots)
- [How to Use](#-how-to-use)
- [Lessons and Scoring](#-lessons-and-scoring)
- [Getting Started](#-getting-started)
- [Addresses](#-addresses)
- [Project Structure](#-project-structure)
- [Tech Stack](#-tech-stack)
- [Contributing](#-contributing)
- [License](#-license)
- [Connect with Me](#-connect-with-me)

## ✨ Features

- 🔤 **Two trainers**: **Latin** with 21 lessons (home row, every letter, words, capitals, numbers, IT words, sentences, JavaScript and Python code) and **Cyrillic** with 16 lessons (home row, every letter, words, capitals, sentences).
- ⌨️ **On-screen keyboard**: the next key glows, and on the Cyrillic trainer every key is relabelled to ЙЦУКЕН (ё, х, ъ, ж, э, б, ю included).
- ✋ **Finger hints**: drawn hands raise the finger that presses the next key, and a badge names it ("Left middle finger").
- 📊 **Real scoring**: words per minute, accuracy, errors and time, with a goal per lesson and up to ⭐⭐⭐.
- 🔓 **Step-by-step progress**: 85% accuracy or more unlocks the next lesson; lessons are grouped into four stages with progress bars.
- 🌐 **Wrong-layout hint**: a Latin letter where a Cyrillic one is expected (or the other way round) tells you to switch the system keyboard layout.
- 🗣 **Three interface languages**: Uzbek (default, new Latin alphabet), Russian and English.
- 📱 **Works on phones**: a hidden text field brings up the phone keyboard, and the text wraps between words on narrow screens.
- 🔒 **Private**: progress stays in the browser (`localStorage`); nothing is sent anywhere.
- 🔊 **Extras**: key-click and error sounds (with a mute button), fullscreen mode, Back/Forward navigation between lessons.
- ⚡ **Zero dependencies**: open `index.html` and start typing.

## 📸 Screenshots

All screenshots come from real lessons typed in the browser.

| 🗂 Lesson list (Uzbek UI) | ⌨️ Latin lesson in progress |
| :---: | :---: |
| ![Lesson list](./screenshots/lessons.png) | ![Latin lesson](./screenshots/lesson-typing.png) |
| 🔠 **Cyrillic lessons (Russian UI)** | 🌐 **Cyrillic lesson with the wrong-layout hint** |
| ![Cyrillic lesson list](./screenshots/cyrillic-lessons.png) | ![Cyrillic lesson](./screenshots/cyrillic-layout-hint.png) |
| 🏆 **Lesson complete (English UI)** | |
| ![Result window](./screenshots/result.png) | |

### 📱 Mobile (390 px)

| Lesson list | Lesson |
| :---: | :---: |
| <img src="./screenshots/mobile-lessons.png" alt="Mobile: lesson list" width="260"> | <img src="./screenshots/mobile-lesson.png" alt="Mobile: lesson" width="260"> |

## 🕹 How to Use

1. 🔀 Pick a trainer with the **Latin / Cyrillic** switch in the top bar, and the interface language with **UZ / RU / EN**.
2. 📋 Choose a lesson, or press **Continue** to open the next one.
3. ⌨️ Switch your system keyboard to the matching layout (English US for Latin, Russian for Cyrillic).
4. 👀 Type the text without looking at your hands: the next key glows and the raised finger shows which one to use.
5. ❌ A wrong key marks the letter red and counts as an error; press the right key to move on.
6. 🏁 At the end you see WPM, accuracy, errors, time and stars, with **Next lesson**, **Try again** and **Lesson list**.

## 🎯 Lessons and Scoring

| Rule | Value |
| --- | --- |
| Accuracy goal | 90% |
| Speed goal | grows from 8 WPM (first lesson) to 30 WPM (last lesson) |
| ⭐⭐⭐ | both goals reached |
| ⭐⭐ | one goal reached |
| ⭐ | accuracy at least 85% |
| No stars | accuracy below 85%, the next lesson stays locked |

WPM counts five typed characters as one word and is shown only after the first 3 seconds, so one quick key never reads as 120 WPM.

| Stage | Latin | Cyrillic |
| --- | --- | --- |
| 1. Home row | lessons 1–5 | lessons 1–5 |
| 2. All letters | lessons 6–13 | lessons 6–13 |
| 3. Words, Shift and numbers | lessons 14–17 | lessons 14–15 |
| 4. Sentences (and code) | lessons 18–21 | lesson 16 |

The Latin lessons use Uzbek words that can be typed on a plain US QWERTY keyboard.

## 🚀 Getting Started

Open `index.html` in a browser. It works straight from disk (`file://`).

Or serve the folder with any static server:

```sh
git clone https://github.com/Iqbolshoh/javascript-typing-trainer.git
cd javascript-typing-trainer
python3 -m http.server 8000
# open http://127.0.0.1:8000/
```

It runs as is on GitHub Pages or any static host. The only external request is the optional Google Fonts stylesheet (Inter, JetBrains Mono, Plus Jakarta Sans).

`i18n/*.json` are the source of the interface strings and `images/*.svg` the source of the keyboard and hand drawings. The bundles `js/i18n.js` and `js/svg-assets.js` are generated from them, so the page also works from `file://`, where `fetch()` is blocked:

```sh
python3 tools/build_i18n.py          # rebuild js/i18n.js after editing i18n/*.json
python3 tools/build_svg.py           # rebuild js/svg-assets.js after editing images/*.svg
python3 tools/build_i18n.py --check  # fail if the bundle is out of date (build_svg.py too)
```

## 🔗 Addresses

| Address | Opens |
| --- | --- |
| `index.html` | the last used trainer (Latin by default), lesson list |
| `?game=latin` / `?game=cyrillic` | that trainer's lesson list |
| `?game=cyrillic&level=3` | lesson 3 of the Cyrillic trainer (`?lesson=3` and `#3` work too) |
| `?lang=ru` | the interface in Russian (`uz`, `ru`, `en`) |

The browser's Back and Forward buttons move between the lesson list and lessons.

## 🗂 Project Structure

```
javascript-typing-trainer/
├── index.html            # top bar (exit, title, Latin/Cyrillic, UZ/RU/EN, sound, fullscreen) + game stage
├── css/
│   ├── style.css         # colour tokens, buttons, top bar, lesson board, typing screen
│   └── vkeyboardhand.css # on-screen keyboard and hands
├── js/
│   ├── core.js           # shared helpers: t(), el(), storage, icons, stars, sounds, modal, lesson board
│   ├── typing.js         # layouts, lessons, typing logic, scoring, start-up and routing
│   ├── vkeyboardhand.js  # on-screen keyboard + hands widget
│   ├── i18n.js           # generated from i18n/*.json
│   └── svg-assets.js     # generated from images/*.svg
├── i18n/                 # uz.json, ru.json, en.json interface strings
├── images/               # keyboard.svg, hand.svg
├── tools/                # build_i18n.py, build_svg.py bundle generators
└── screenshots/          # pictures used in this README
```

Saved data (`localStorage`): `itf_games_typing_latin`, `itf_games_typing_ru` (unlocked lesson, stars, best results), `itf_games_last_level_<game>`, `itf_games_last_game`, `itf_games_sound_enabled`, `itf_games_lang`.

## 🛠 Tech Stack

- 🧱 **HTML5**: one page with a top bar and a live game stage.
- 🎨 **CSS3**: custom properties, flexbox and grid, responsive layout for desktop and phones.
- ⚙️ **Vanilla JavaScript (ES6)**: no framework; Web Audio for sounds, the History API for routing, `localStorage` for progress.
- 🖼 **SVG**: keyboard and hands based on [vkeyboardhand](https://github.com/ayuday/vkeyboardhand) (MIT), icons from [Lucide](https://lucide.dev) (ISC).
- 🐍 **Python 3**: two small scripts that bundle the JSON strings and SVG drawings.

Part of the IT House games at [itfast.uz/games](https://itfast.uz/games).

## 🤝 Contributing

Ideas and fixes are welcome: new lessons, another keyboard layout (for example Uzbek Cyrillic), better statistics.

1. 🍴 Fork the repository.
2. 🌿 Create a branch: `git checkout -b feature/my-idea`.
3. 🔧 After editing `i18n/*.json` or `images/*.svg`, rebuild the bundles (`python3 tools/build_i18n.py`, `python3 tools/build_svg.py`).
4. 📬 Commit, push and open a pull request.

## 📄 License

MIT, see [LICENSE](LICENSE).

## 📬 Connect with Me

💬 I love meeting new people and discussing tech, business, and creative ideas. Let's connect! You can reach me on these platforms:

<div align="center">

[![Website](https://img.shields.io/badge/Website-4285F4?style=for-the-badge&logo=googlechrome&logoColor=white)](https://iqbolshoh.uz)
[![Gmail](https://img.shields.io/badge/Gmail-EA4335?style=for-the-badge&logo=gmail&logoColor=white)](mailto:iilhomjonov777@gmail.com)
[![GitHub](https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/iqbolshoh)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white)](https://linkedin.com/in/iqbolshoh)
[![Telegram](https://img.shields.io/badge/Telegram-26A5E4?style=for-the-badge&logo=telegram&logoColor=white)](https://t.me/+998997799333)
[![WhatsApp](https://img.shields.io/badge/WhatsApp-25D366?style=for-the-badge&logo=whatsapp&logoColor=white)](https://wa.me/998997799333)
[![Instagram](https://img.shields.io/badge/Instagram-E4405F?style=for-the-badge&logo=instagram&logoColor=white)](https://instagram.com/iqbolshoh.dev)
[![X](https://img.shields.io/badge/X-000000?style=for-the-badge&logo=x&logoColor=white)](https://x.com/iqbolshoh_dev)
[![YouTube](https://img.shields.io/badge/YouTube-FF0000?style=for-the-badge&logo=youtube&logoColor=white)](https://www.youtube.com/@iqbolshoh_dev)

</div>
