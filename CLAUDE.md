# "How" channel: house rules for every video

Animated explainer Shorts in three series on one channel: **How do you move that? / How do you build that? / How does this work?**
These are the owner's standing rules, carried over from their story channel (`silencator/shorts`). They love how those videos look and want **everything the same here**: 2D characters in a 3D world, music, captions, sound effects, transitions, rhythm. Only the topic and the main character are new. Keep the two channels apart: nothing for this channel goes into the `shorts` repo.

**Read first, every new chat:** the owner's skill file is loaded below. Where it differs from these rules, these rules win (60 fps not 30, the owner's own ElevenLabs voices, captions on).

@skills/higgsfield-code-video-pipeline-v2-skill.md

**Look at `style/look.jpg` before building anything**: twelve frames from finished videos. New videos must look like they belong next to them.

## Status (update this as things get decided)
- [x] **The host is Dr. Watt** (picked by the owner from five options; the other four stay in `host/options/`). See "The host" below.
- [x] **First video made: `lighthouse/`** (How do you move a lighthouse? 77.5 s, 55 shots, sent to the owner 24 Dec 2026, their verdict not in yet). It already has Dr. Watt, an outdoor 3D world with 3D clouds, and `tools/heads.mjs` (lists faces cut by the frame or under a caption). Look there for how the host was used in a full video; its `SCRIPT.md` has the notes.

## This channel's stories
- The host explains and is on screen in most shots, reacting, pointing and testing things, not standing still next to a diagram. Side characters try the stupid way first.
- **Show the mechanism.** Every step must be visible as it is said: cutaways, scale comparisons, arrows, labels, a number on screen. If the sound is off, the viewer should still get how it works.
- **Hook:** something strange is already happening in frame 1; first sentence about 12 words or less; say what is strange, never why (the why is the reveal). No "hi", no "did you know". It must be true to the video.
- **Check the facts** (numbers, dates, how it was really done) against good sources before building. If the script has a wrong fact, tell the owner and suggest the fixed line; don't change the wording yourself. Never call something a true story unless it was checked.
- Good length is 65-75 s (the owner also posts on TikTok, where they want videos over 1 minute). Never pad or stretch a script for it.

**The owner's routine:** they start a new chat and send the script and the voice file(s), sometimes with a video too. That is the whole brief. Everything below is already decided, so don't ask about style, transitions, motion, captions, voice speed or sound, and don't make them re-explain anything. If they send a video, look at frames from it and take it as a reference for look and rhythm (not its story or characters), unless they say otherwise. In the first reply: say in a few lines what the story is and how you'll build it, give the finish time in Swiss time, and start working. Ask only if something is really missing (no audio, script and audio don't match). Swear words: keep them in the voice, censor them in captions and on screen ("A**HOLE").

## What is in `reference/`
The source of every video from the story channel, for looking up how something was done (sets, props, transitions, mixes). Don't edit them and don't reuse their stories.
- `lake-cabin/`: **the starting point for a new video.** Newest complete toolset (voice levelling in the mix, colour fix in `assemble.py`, `edges.sh`, `shots_sheet.sh`, `render_split.sh`).
- `comfy-bride/`: approved by the owner ("you did absolutely cook again, keep doing this"): the standard for rhythm, transitions, captions and sound. `gummy-bears/` was approved before it.
- `duo/`: the story channel's own pair. The model for how to build the host, not characters for this channel.
- `ex-wedding-2/`, `netflix-chill/`, `wrong-dave/`: scripts only. All other folders: more finished builds; each `SCRIPT.md` has its notes.

## Format and delivery
- Vertical 9:16, 1080x1920, **60 fps, 20 Mbps** H.264, AAC audio, mastered to about -14 LUFS (true peak under -1.5 dB).
- About 60 s long; if the owner's script runs longer (comfy-bride is 74 s), keep the whole script. Before any long render, tell the owner how long it will take (minutes, and the clock time in Swiss time).
- Check the encoded file before sending: frame count, duration, the audio stream, and frames grabbed at key times.

## Look (approved style)
- 2D cartoon characters (round white heads, stick limbs, flat outfits) living inside a beautiful 3D set, built in three.js and rendered frame by frame (`film.js`, `characters.js`, `render.mjs` in each project).
- **The host, Dr. Watt,** is the main character of every video. Never change: the light-bulb shaped bald head, the orange filament curl on top, the round blue glasses, the grey screw collar as a neck, the orange side tufts. Only clothes and role change. **His head lights up when he explains the answer** (`lit: 1`): save it for the one or two real "that's how" moments. Don't put `him` and `her` from the story channel in these videos unless the owner asks.
  - `python3 host/install.py <project>` puts him in a project copied from `lake-cabin` (before `npm install` or after; safe to run twice), then `bash tools/build.sh`. Outfits (cast ids): `watt` (lab coat, default), `wattKnit`, `wattBuild` (hard hat, vest), `wattSuit`, `wattField`, `wattRain`, `wattSpace`, `wattPj`.
  - Pose: `expr`, `arms`, `prop`, `lit`, `tilt`, `talk`, `gaze`, `walk`, `hand: 'L'`. Explaining arms: `idea`, `point`, `pointL`, `present`, `presentL`, `show`, `pointer`, `think`, `board` (own drawing with `boardDraw`), `push`. Props: `pointer`, `wrench`, `hammer`, `chalk`, `magnifier`, `bulb`, `gear`, `roll`. All of it on the sheets in `host/out/` (`faces`, `poses`, `wear`, `in_3d`).
- Everyone else (workers, customers, crowd) is a random simple character with a round white head, new for each video.
- The characters must feel like they live in the 3D world: real light and shadows on them, contact shadows under them, practical lights in the set.
- Non-stop motion like the owner's reference: the camera never sits still, a new shot about every 2 s, something always happening on screen.
- Captions: Montserrat 900, white with a black outline, yellow keywords (pink for a female speaker's keywords), 1-3 words at a time, popped in on the word, placed low in the frame (y about 1440 of 1920), clear of faces. Quoted words of a second character get their own color even when one narrator reads them.

## Editing rules (the owner's priority)
- **No fade-in from black, no fade-out, no black frames.** Frame 1 is the first scene at full brightness.
- **No glitches**: no flicker, frame jumps, popping objects or mismatched frames at splice points.
- **No basic or boring transitions**: no slide-left/slide-right, no generic effect pasted on every cut.
- **No hard cuts at all.** Every cut is a camera move that carries you into the next shot, so the film feels like a loop going in and out: push through (to a closer shot or the same subject), pull back (to a wider shot), or a whip toward where the next subject is (their left or right). Mix them; don't whip every cut. (`reference/comfy-bride/parts/shots.part.js`: name the move per shot with `tr`, otherwise `kindOf` assigns it.)
- Make the video feel like one continuous camera: transitions come from the camera direction itself.
  - Keep the movement direction consistent from shot to shot; a cut continues the direction the camera is already moving.
  - Use match cuts where the composition allows (wide to close on the same person, the push-in aiming at where they sit in the next shot).
  - Use subtle push-ins and pull-outs; carry the camera's momentum across hard cuts so nothing jumps.
  - Whip pans with short, light motion blur only where they fit, never on every cut. Real punch-in zooms only on 2-3 big story beats.
  - A transition must never cover the captions or hide a character's face.
- Design the transitions **before** the final render, not as a fix afterwards.

## Sound
- Voice sets the clock; never change its pitch. **Always check the speed of the owner's take and fix it yourself, without asking**: trim pauses over 0.24 s down to 0.24 s, then speed up with pitch-preserving `atempo`, about 1.15x to 1.2x (`tools/voice.py`; most videos used 1.17x to 1.2x). If the take is already fast, use less or none. Keep the longer pauses around the punchlines: `KEEP` in voice.py lists them by their time in the original file, so empty it and refill it for each video. Re-check with faster-whisper that every word is still there, and tell the owner what you changed.
- **One voice level from start to finish** (ElevenLabs takes get quieter towards the end; the level ride at the top of `reference/lake-cabin/tools/mix.py` fixes it). Music bed ducked under the voice, a sound for every visible action (whooshes on whips, crowd reactions, etc.), and a moment of silence where the story calls for it.
- Licensed music and sound effects come from the Epidemic Sound catalog through Higgsfield (downloads use no credits). **Music used so far:** "Pizzicato, Funny 04" for playful parts, "Funny Orchestra, Slight Suspense" for tension, and a funky or piano track where the mood needs it. Usual effects: whoosh, hit, pops, boing, stamp, page, ding, sparkle, coins, gasp, record scratch. `reference/lump/tools/fetch_sfx.py` lists Epidemic Sound ids for a full set; each `mix.py` shows levels and timing.

## Story and voice
- Scripts are original, or adapted and polished by us. Don't copy another channel's script or characters.
- The owner records the voices in ElevenLabs. Every line belongs to the right speaker's voice: a female character's lines in the female voice.

## Working with the owner
- They want speed: give time estimates up front, work on things in parallel, and only re-render what changed (every frame is a pure function of t, so short spans can be re-rendered and spliced).
- Don't spend Higgsfield credits without quoting the price first.

## When the owner gives a script and voice files: do this without asking
1. Copy `reference/lake-cabin/` as the starting point for the new project folder (`<slug>/`, at the top of this repo): `lib.js`, `render.mjs`, `index.html`, `characters.js`, `parts/` (head, set, shots, post; `tools/build.sh` joins them into `film.js`), `tools/`. Put the host in with `python3 host/install.py <slug>`. Replace its script, voice, words, sets and shots, and search the tools for its old numbers and name (`TOTAL`, chunk length, `KEEP`, end time in `edges.sh`/`shots_sheet.sh`, `lake-cabin`). Run `npm install` there (`three`, `puppeteer-core`, `@fontsource/montserrat`). Chromium is at `/opt/pw-browsers/chromium-*/chrome-linux64/chrome`.
2. Join the voice files into `audio/voice.wav` in script order and get word timings with `tools/words.py` (faster-whisper; check that no words were skipped).
3. Sound files are not in git (`audio/sfx/` is ignored): download new ones for each video. Design the cast in `characters.js` and build the 3D set for the story in `film.js`.
4. Write the shot list in `film.js` timed to the words (a new shot about every 2 s), with transitions designed into the camera moves as described above. Render draft stills, review them, and send the owner 3-4 preview images early.
5. Mix the audio with `tools/mix.py`: music bed plus sound effects from Epidemic Sound through Higgsfield, mastered to -14 LUFS.
6. Run `node render.mjs --cuts` (writes `out/cuts.json`, which mix.py uses for a sound on every transition). Tell the owner the render time, then render in parallel frame-aligned chunks (`tools/render_final.sh`: set the frames per chunk, and `TOTAL` and the file name in `assemble.py`; 4 at a time, `--n=4 --msaa=0`, detached so it survives the 2-hour background limit). Assemble with `tools/assemble.py`: 60 fps, 20 Mbps, with the mix.
7. Verify the file, look at frames from every transition, send the MP4, commit and push.

Render speed on the cloud machine (4 CPUs, software WebGL): about 4.5 s per frame per worker with `--n=4`, so about 1.1 s per frame with 4 workers. A 74 s video (4440 frames) took 1 h 20 min, plus about 10 min to assemble and check. Don't render test stills while the final render runs: it slows the render. Build first, test on stills, and render the full video once.

Lessons from earlier builds:
- Bright outdoor sets wash out the white faces: keep the sun, sky and key lights low, and check faces on the first stills.
- Two-shots: step the camera back until both people are fully in frame.
- Before the final render, make stills one frame before and after every cut and look at them all.
- AAC encoding raises the peak a little: measure loudness and true peak on the final MP4, not only on the mix.
- The finished MP4 is not saved in git: send it in the chat and tell the owner to download it.
- This repo is public: never commit keys, signed download links or licensed sound files.
- New chats start from `main`: merge finished work and rule changes there (ask the owner if the session may only push to its own branch), or the next chat won't know about them.

## Script structure (every script, about 60 s)
The owner's script format. Every Short follows these four parts, labelled in SCRIPT.md:
1. **Hook**: a surprising question or problem, in the first line.
2. **Build**: why it is so hard: two or three details or failed attempts, each one worse.
3. **Explanation**: how it is really done, step by step, shown on screen (cutaway, scale, arrows, labels).
4. **Payoff**: the answer to the opening question, with a last joke that leads into the next video.
Mark every voice line MALE or FEMALE with the speaker's name, and number the voice files in order (01_host, 02_customer, ...) so the owner can record them separately in ElevenLabs.
