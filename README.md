# Melvor 3D — Full Wiki Idle RPG

A browser-based 3D Three.js idle RPG inspired by **Melvor Idle**, powered by the Melvor Idle Wiki dataset (24 skills, Mastery Pools, 371 monsters, 29 dungeons, Slayer, Prayer, Standard & Ancient Magic, Farming, Thieving, Agility, Summoning, Astrology, and Township) with real-time multiplayer on the island!

## Play Online (GitHub Pages)
- **Live URL**: https://frankiesonpc1080.github.io/melvor-3d/
- **Multiplayer Invite Link**: Append `?room=your-room-name` (or click **Multiplayer -> Copy Invite** in-game) and share the URL with friends to see each other live on the 3D island with overhead health bars, nametags, gear, and island chat.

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
