# Melvor 3D — Full Wiki Idle RPG

A browser-based 3D Three.js idle RPG inspired by **Melvor Idle**, powered by the Melvor Idle Wiki dataset (24 skills, Mastery Pools, 371 monsters, 29 dungeons, Slayer, Prayer, Standard & Ancient Magic, Farming, Thieving, Agility, Summoning, Astrology, and Township) with real-time multiplayer on the island!

## Play Online (GitHub Pages)
- **Live URL**: https://frankiesonpc1080.github.io/melvor-3d/
- **Multiplayer Invite Link**: Append `?room=your-room-name` (or click **Multiplayer -> Copy Invite** in-game) and share the URL with friends to see each other live on the 3D island with overhead health bars, nametags, gear, and island chat.

## Saves and recovery

Cloud saves are the default. Create an account with a character name, email, cloud password and training pace. Open the confirmation link to sign in automatically. On the cloud sign-in screen, enter your email and select **Resend confirmation email** or **Forgot password?**. Both links are single-use. Password recovery applies only to cloud accounts. Your first verified login creates the cloud save automatically. Only one device or tab can play a cloud character at a time. Log out to save before switching devices. After an unexpected close, wait one minute before signing in elsewhere. Changes since the last successful save may be missing after a crash. Cloud sign-in requires only email and password. On a private device, check **Remember me** to store a renewable session token in this browser. Log Out clears it. The game never saves your cloud password.

For an existing local character, select **Use a local character on this device** and sign in. To migrate, open **Settings → Cloud saves**, register, confirm the email, sign in there and choose **Upload & sync**. This step is only for migrating a previous local save. Upload only if this device has the progress you want to keep.

- Linked characters sync every 30 seconds while active. Local backups stay available. Check cloud status before switching devices.
- If another device updates your cloud save, syncing pauses. Export the local copy before choosing which version to keep.
- In **Settings**, preview a dated backup before importing it. An unreadable save is preserved. A stale tab cannot replace a more recent save.
- Both trade partners must use the same mode. Cloud trades settle against both players’ saved revisions in one database transaction. Resume interrupted trades on the original device. Local trades depend on the other player reconnecting.
- Existing saves cannot reconstruct previously lost items. A legacy equipped quiver with no quantity starts with one item.

## Exploring the update

Use the island guide for **Village Green** games and the **Island journal**. The journal has a training plan, favourites, session rates, diary, quests and equipment presets. Queues pause after reload. The active skill can keep earning offline progress for up to eight hours.

Open **My cottage** for the property, garden and party controls. Click another player to see friendship, whisper and party options. Party challenges count damage together while each player keeps their own encounter and loot. Challenge scores are reported by clients. Use **Settings → Graphics & accessibility** for mobile quality, text sizing, reduced motion and diagnostics.

## Local Development (Collaborator Quickstart)
No Node.js or build step required — Three.js is vendored in `vendor/three/`.

1. Clone the repository:
   ```bash
   git clone https://github.com/Frankiesonpc1080/melvor-3d.git
   cd melvor-3d
   ```
2. Start the local HTTP server (Windows one-click or Python 3):
   - Windows: double-click `start.bat`
   - Any OS: `python serve.py 8080`
3. Open `http://localhost:8080` in your browser.

## Re-syncing Wiki Data
To refresh `src/data/wikiData.js` from `wiki.melvoridle.com`:
```bash
python scripts/sync_wiki_data.py
```

## Verification and database setup

The browser checks use Chrome and Playwright Core against a local server on port 8129. Run the JavaScript checks from the repo root with Node 24. The cloud browser test intercepts external requests. SQL checks use isolated fixtures inside a rolled-back transaction.

For an independent deployment, apply the migrations in `supabase/migrations` in filename order, configure email confirmation and the site URL in Supabase Auth, and set the project URL and **publishable** key in `src/state/Cloud.js`. Never include a service-role key in the site. The private trade ledger is accessible only through the transaction function. Cloud storage and trade settlement do not validate locally earned XP or make combat server-authoritative.

### Account settings

While signed into the cloud, open **Save & Settings → Account settings**. A character rename keeps the original save slot and account permissions. Password and email changes require the current password. Confirm an email change from both inboxes.

Each device entry represents a browser session. Browser labels are approximate. Signing out a session blocks cloud save access immediately. Open games check for revocation every 45 seconds and when returning to the tab. Offline copies remain on that device.
