# MagiBot Research

## What is MagiBot?

MagiBot is a Discord bot (by developer T0TProduction) that plays a personalized sound clip when a user joins a voice channel. It was available as a public hosted bot on ~2,794 Discord servers.

- GitHub: https://github.com/T0TProduction/MagiBot
- License: MIT (free to use, modify, self-host)
- Language: TypeScript / Node.js

## Why did it go offline?

MagiBot was hosted for free on **Heroku** — a popular platform for running hobby apps. In **November 2022**, Heroku removed all free plans. Thousands of Discord bots (including likely MagiBot's public instance) went offline overnight because their hosts shut down.

The **code still exists** and is still being updated, but the free public instance is down.

## Features MagiBot had

| Feature | Description |
|---|---|
| Joinsounds per user | Each user sets their own custom sound |
| Channel whitelisting | Admins choose which voice channels trigger sounds |
| Karaoke/queue mode | Turn-based queue for events |
| Salt ranking | Fun feature for tracking "salt" between users |
| User blacklisting | Block specific users from using the bot |

## How joinsounds work (technical overview)

1. Discord tells the bot when someone joins a voice channel (via the `voiceStateUpdate` event)
2. The bot joins the same voice channel
3. The bot plays an audio file through FFmpeg (a free audio tool) which converts the file into the format Discord needs (called Opus)
4. After playing, the bot leaves the channel

## Similar bots / alternatives

| Bot | Language | Notes |
|---|---|---|
| Join Sound Johnson | Rust | Closest drop-in replacement, available as hosted bot |
| discord-soundbot | TypeScript | Self-hosted, supports entrance AND exit sounds |
| discord-bot-join-audio | JavaScript | Simple, lightweight |
