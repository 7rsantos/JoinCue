# User Feedback Messages

These are the messages the bot sends in response to commands. All messages are **ephemeral** — meaning only the person who ran the command sees them. They disappear after a short time and don't clutter the chat.

## `/joincue set`

| Situation | Message |
|---|---|
| Success (own sound) | `✅ Your join sound has been set to **filename.mp3**.` |
| Success (admin setting for someone else) | `✅ Join sound set to **filename.mp3** for @Username.` |
| File too large | `❌ That file is too large. Maximum size is 10MB.` |
| Wrong file format | `❌ Unsupported format. Please upload an MP3, OGG, or WAV file.` |
| File too long | `❌ That file is too long. Maximum duration is 20 seconds.` |

## `/joincue remove`

| Situation | Message |
|---|---|
| Success (own sound) | `✅ Your join sound has been removed.` |
| Success (admin removing for someone else) | `✅ Join sound removed for @Username.` |
| No sound was set | `ℹ️ You don't have a join sound set.` |
| Admin trying to remove for user with no sound | `ℹ️ @Username doesn't have a join sound set.` |

## `/joincue preview`

| Situation | Message |
|---|---|
| Not in a voice channel | `❌ You need to be in a voice channel to preview your sound.` |
| No sound set | `ℹ️ You don't have a join sound set yet. Use /joincue set to add one.` |
| Bot is busy in another channel | `❌ The bot is currently busy in another channel. Try again in a moment.` |

## `/joincue whitelist add`

| Situation | Message |
|---|---|
| Success | `✅ **#channel-name** will now trigger join sounds.` |
| Already whitelisted | `ℹ️ **#channel-name** is already whitelisted.` |
| Not a voice channel | `❌ That is not a voice channel. Please select a voice channel.` |
| Bot lacks permissions | `❌ I don't have permission to join **#channel-name**. Make sure I have View Channel, Connect, and Speak permissions there first.` |

## `/joincue whitelist remove`

| Situation | Message |
|---|---|
| Success | `✅ **#channel-name** will no longer trigger join sounds.` |
| Not whitelisted | `ℹ️ **#channel-name** is not whitelisted.` |

## `/joincue whitelist list`

| Situation | Message |
|---|---|
| Channels exist | `📋 Whitelisted channels: **#channel-one**, **#channel-two**` |
| No channels whitelisted | `ℹ️ No channels are whitelisted yet. Use /joincue whitelist add to add one.` |

## Notes

- All messages use Discord's ephemeral flag — only visible to the user who ran the command
- These can be adjusted later without affecting any logic — they're just strings
