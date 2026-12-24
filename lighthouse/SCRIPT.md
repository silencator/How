# How do you move a lighthouse? (Cape Hatteras, 1999)

Series: How do you move that? Host: Dr. Watt. Length: 77.5 s, 4650 frames at 60 fps.
Voice: the owner's own ElevenLabs take (one narrator, 94.9 s), wording unchanged. Pauses trimmed to 0.24 s, then 1.2x with pitch kept (`tools/voice.py`).

## Hook (MALE, narrator)
Imagine waking up and discovering that someone is moving your entire lighthouse.
Not the light. Not the equipment. The actual building.
That's exactly what happened in North Carolina.

## Build (MALE, narrator)
For more than a century, the Cape Hatteras Lighthouse had stood in the same location. But the ocean was getting dangerously close.
When it was built in 1870, the lighthouse stood about 1,500 feet from the shoreline. Over the years, erosion brought the Atlantic Ocean frighteningly close to its foundations.
At one point, the water was just 60 feet away.
So engineers came up with a solution that sounds completely ridiculous.
They were going to move the entire lighthouse.
And this wasn't some little garden tower. It weighed approximately 4,830 tons and stood 193 feet tall.

## Explanation (MALE, narrator)
First, they separated it from its original foundation and lifted it using enormous hydraulic jacks.
Then they placed the entire structure onto a specially engineered steel support system, with rollers and tracks underneath.
But here's the crazy part.
They didn't move it with one giant push.
Hydraulic jacks pushed the entire lighthouse forward in small five-foot increments, while dozens of sensors monitored its movement and stability.
And after more than a year of preparation, the actual journey took just 23 days.
On July 9, 1999, the lighthouse finally reached its new location, 2,900 feet away.

## Payoff (MALE, narrator)
They had moved a 4,830-ton lighthouse without demolishing it.
And the best part?
The lighthouse still stands there today, doing exactly what it was built to do.

## Facts checked
Built 1870, about 1,500 ft from the sea; 4,830 tons; 193 ft; moved 2,900 ft in 23 days (17 June to 9 July 1999); 5-foot pushes, then the jacks were reset; roller dollies on steel track; 60 sensors for tilt and vibration.
On-screen "≈ 800 elephants" is our own comparison (about 6 tons each). The years and feet counting during the erosion shot are illustrative between 1870 and the 1970s.
The tower was under restoration with a temporary light when this was made.

## Build notes
- Movement inland is left, the sea is on the right. `rig()` draws tower, steel, rollers and track together; `cycle()` drives the 5-foot pushes.
- The world is all 3D, clouds included; only the characters are 2D.
- `hy` on a shot tilts the camera so the first person's head sits at that height, clear of the captions. `node tools/heads.mjs` lists heads that are cut off or under a caption.
- Sound: `python3 tools/fetch_sfx.py`, then `python3 tools/mix.py && bash tools/master.sh`.
