---
title: "One App, Four Ways: Building and Shipping switchlog"
date: 2026-12-14
summary: "I built a tiny tool that saves where you were before you switch tasks, then shipped it as a pip package, a snap and a rock. The snags, the fixes and what each format taught me."
tags: ["switchlog", "python", "packaging", "snap", "rock", "canonical"]
draft: false
---

You know the feeling. You are deep in a bug, someone pings you for a meeting, and an hour later you are staring at your editor with no idea what you were about to try next. Every context switch costs a few minutes of rebuilding your own train of thought.

So I built **switchlog**, a tiny tool for exactly that moment. Before you switch, you save a snapshot: what you were doing, your next step, and any links. When you come back, one command shows it:

```bash
switchlog save "fixing the login bug" --next "write a failing test for expired tokens" --tag work
switchlog resume
```

Those two lines are typed into a terminal, a text window for giving the computer instructions. The first saves a note; the second shows it back to you.

The app itself is small on purpose. The real experiment was shipping it four ways, using the packaging formats Canonical supports:

| Format | In everyday terms | What I shipped in it | Who it is for |
|---|---|---|---|
| **pip** | Python's built-in app store. Anyone who has Python installed can get a tool with one command. | The note-taking commands and a small desktop window | People who use Python |
| **snap** | A sealed, ready-to-use box for Linux computers. Everything the app needs is inside, it updates itself, and it runs in a sandbox, so it can only touch what you allow. | The note-taking commands | Anyone on Linux |
| **rock** | A shipping container for software. Companies run their online services in containers so every copy behaves the same on any server. | The sync server (Part 4) | People running services online |
| **charm** | A container plus an automatic operator. It comes with instructions so a tool called Juju can install, connect and look after the app for you. | The sync server, connected to a database | Teams running many services |

This is the story of building it, the snags I hit, and what each format taught me.

## A few words you'll see

- **Linux:** a free operating system, like Windows or macOS, that runs most of the servers on the internet. Ubuntu, made by Canonical, is one of the most popular versions.
- **Package:** an app wrapped up so other people can install it easily.
- **Server:** a computer, or a program on one, that runs online and answers requests from other computers.
- **Database:** an organised store of information that a program can search and update.
- **Cloud virtual machine:** a computer you rent by the hour from a company like Google and control over the internet.
- **Automated tests:** small programs that use your app and check it still does what it promises.

## Part 1: Building the heart of the app, and sharing it with pip

I started with the part that saves and finds notes, because every later version would reuse it. It is split into four small files, each with one job:

- **What a note is.** A snapshot holds your task, your next step, notes, links and tags. Each one also gets a random ID that no other note will ever share, so notes from two laptops never get mixed up. It also gets a time in UTC, one world clock, so notes written in different time zones still line up in order.
- **Where notes are kept.** This file picks the normal place for app data on Mac, Windows or Linux, and a special private folder when the app runs inside a snap. That small decision paid off later.
- **How notes are stored.** Notes go into SQLite, a whole database that lives in one file on your computer, with nothing extra to set up.
- **The commands you type.** `save`, `resume`, `list`, `show` and `delete`. When something goes wrong, the error message tells you what to do next.

I also kept the app to just one outside library (ready-made code written by someone else). Every extra library is one more thing that can break or must be bundled, so staying lean made every later format easier.

Then I wrote automated tests. On the very first run, one failed: my "No snapshots yet" message was printed as normal output instead of as an error.

### Sharing it through pip

To turn my code into something other people can install, I added a short settings file. It tells Python the app's name, and that typing `switchlog` should start it.

I built the package, installed it on a fresh setup to make sure it worked outside my own computer, and uploaded it to TestPyPI, the practice version of Python's public app store. The upload took under a minute, and anyone with Python can now install switchlog with one command.

## Part 2: A small desktop window

Halfway through, I realised that not everyone wants to type commands to save a note. So I added a simple desktop window, built with Tkinter, the window toolkit that comes with Python. It has three parts: your latest note at the top, a form to save a new one, and a list of recent notes with Show and Delete buttons.

Because the note-saving logic already lived in its own files, the whole window took just one new file. It shares the same storage as the commands, so a note saved in the window shows up when you type `switchlog list`, and the other way round.

The window counted as a new feature, so the version number went up to 0.2.0.

## Part 3: The snap that worked on the first try

A snap packs a Linux app into one sealed box together with everything it needs, so the same snap runs on any version of Linux. A snap can also be **strict**, which means it lives in a sandbox. It can only reach the internet, your files or other parts of the computer if it is given a specific permission, called a **plug**.

Snaps are built on Linux and I use a Mac, so I rented a Linux computer in the cloud from Google and built it there. The recipe for the snap was about 15 lines long, and it reused the settings I had already written for pip.

The part I like most: **I gave it no permissions at all.** About five minutes after I started the build, the finished snap worked on the first try, every command included.

That is thanks to a decision from Part 1. A sandboxed snap isn't allowed to write to the usual app folders, but it does get a private folder of its own. My code already checked whether it was running inside a snap and, if so, kept notes in that private folder. So it never needed access to anything else. When syncing comes to the snap, it will need exactly one permission, to use the network. Asking only for what you truly need is called **least privilege**.

I left the desktop window out of the snap for now. Windows need extra permissions inside a sandbox, and testing one on a cloud computer with no screen takes extra setup.

## Part 4: Syncing between computers, and the rock that almost forgot a file

Notes on one laptop are useful; notes that follow you to your other computer are better. For that, switchlog needed a **sync server**: a small program running online that each of your computers can send notes to and fetch notes from. I built it with FastAPI, a popular Python tool for web services. To keep strangers out, every request has to carry a secret key, a bit like a password, called a **token**.

Two choices kept syncing simple:

- **Sending twice does no harm.** Every note has its own unique ID, so the server recognises notes it already has and skips them. Your computer can send everything, every time, without keeping track of what it already sent.
- **Settings live outside the code.** Which database to use is decided when the server starts, not written into the program. The same code runs on my laptop with a simple file, and in production with a proper database.

To test it, I sent my notes from my Mac, then pretended to be a brand-new laptop with no notes and asked the server for everything. Every note came across, unchanged. By then the project had 14 automated tests.

### Packing the server as a rock: a missing file and a wrong door

A rock is Canonical's take on a container: a sealed box holding a program and everything it needs, so it runs the same on any server. Rocks are slim and run without admin powers, which makes them safer. Their build tool, Rockcraft, even has a ready-made template for apps like mine.

**Bug one: the missing file.** Before building, I asked Rockcraft to show me its full plan. It was going to pack only one of my server's two code files, so the rock would have built happily, then crashed on startup. A few lines fixed it. Lesson: check what a tool plans to do before you trust it.

**Bug two: knocking on the wrong door.** The rock built in five minutes, but every request got cut off, and the usual logs said nothing useful. Inside the rock, a small manager called Pebble keeps the app's own logs, and they showed the problem at once: the server was listening at door 8000 while I was knocking on 8080. (Computers call these doors **ports**.) One fix later, it answered "ok".

## What I learned

1. **Build the heart once, reuse it everywhere.** The commands, the window, the snap and the sync all share the same few files. Adding a new way to use or ship the app never meant starting over.
2. **Fewer moving parts make everything easier.** With only one outside library, the package stayed small and the snap stayed simple.
3. **Plan for the sandbox from day one.** One small decision about where to keep notes, made in Part 1, is why the snap worked on the first try.
4. **Check what your tools are about to do.** Looking at the full recipe caught a missing file before it became a crash.
5. **When something goes quiet, look one layer deeper.** The useful clue was in the logs inside the container, not the ones outside it.
6. **Most problems come from setup, not code.** Many of my snags were about how my computer was set up. I kept a running list of every one (what I expected, what happened and the fix), and it became the most useful file in the project.

## What's next: the charm

The last format is a charm. If a rock is a shipping container, a charm is the container plus an operator who knows how to run it. With Juju, Canonical's tool for running software, one command will set up the sync server and another will connect it to a PostgreSQL database, with no manual wiring. The server is already prepared for this. After that, I'll write simple guides so anyone can get started with switchlog.

## Try it yourself

This last part is for readers who are comfortable typing commands into a terminal. Everything else in the project, including the full list of snags, is on GitHub.

- **Code and friction log:** [github.com/snehassan/switchlog](https://github.com/snehassan/switchlog)
- **Package:** [test.pypi.org/project/switchlog](https://test.pypi.org/project/switchlog)

| Goal | Command |
|---|---|
| Install from TestPyPI | `pip install -i https://test.pypi.org/simple/ --extra-index-url https://pypi.org/simple/ switchlog` |
| Save a snapshot | `switchlog save "what you're doing" --next "next step" --tag work` |
| Pick up where you left off | `switchlog resume` |
| Open the desktop window | `switchlog-gui` |
| Sync between machines | `switchlog sync push` then `switchlog sync pull` (needs `SWITCHLOG_API_URL` and `SWITCHLOG_API_TOKEN`) |
| Build the snap | `snapcraft pack` |
| See what a rock extension adds | `rockcraft expand-extensions` |
| Read the app's logs inside a rock | `docker exec <container> pebble logs <service>` |

*Setup: macOS for development, a Google Cloud e2-standard-4 VM with Ubuntu 24.04 for the snap and rock, Python 3.14, snapcraft 9.2.2.*
