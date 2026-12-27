import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const storyPath = path.resolve(__dirname, '../src/data/story.json');
const story = JSON.parse(fs.readFileSync(storyPath, 'utf-8'));

const errors = [];
const assertExists = (collection, id, context) => {
  if (id && !collection[id]) {
    errors.push(`[MISSING ID] ${context} -> "${id}" not found`);
  }
};

// 1. Rooms & Hotspots validation
for (const [roomId, room] of Object.entries(story.rooms)) {
  for (const hs of room.hotspots) {
    assertExists(story.items, hs.rewardItem, `room.${roomId}.${hs.id}.rewardItem`);
    assertExists(story.items, hs.requiredItem, `room.${roomId}.${hs.id}.requiredItem`);
    assertExists(story.clues, hs.rewardClue, `room.${roomId}.${hs.id}.rewardClue`);
    assertExists(story.puzzles, hs.puzzleId, `room.${roomId}.${hs.id}.puzzleId`);
    assertExists(story.suspects, hs.suspectId, `room.${roomId}.${hs.id}.suspectId`);
  }
}

// 2. Puzzles validation
for (const [puzzleId, puzzle] of Object.entries(story.puzzles)) {
  assertExists(story.items, puzzle.requiredItem, `puzzle.${puzzleId}.requiredItem`);
  assertExists(story.rooms, puzzle.unlockRoom, `puzzle.${puzzleId}.unlockRoom`);
  for (const clueId of puzzle.rewardClues || []) {
    assertExists(story.clues, clueId, `puzzle.${puzzleId}.rewardClues`);
  }
}

// 3. Suspects validation
for (const [suspectId, suspect] of Object.entries(story.suspects)) {
  const checkSlots = (block, label) => {
    if (!block) return;
    assertExists(story.items, block.rewardItem, `suspect.${suspectId}.${label}.rewardItem`);
    for (const slot of block.slots || []) {
      for (const clueId of slot.validClues || []) {
        assertExists(story.clues, clueId, `suspect.${suspectId}.${label}.${slot.label}`);
      }
    }
  };
  checkSlots(suspect.secretInterrogation, 'secretInterrogation');
  checkSlots(suspect.culpritInterrogation, 'culpritInterrogation');
}

if (errors.length > 0) {
  console.error('❌ story.json validation FAILED:');
  errors.forEach((e) => console.error('  -', e));
  process.exit(1);
}

const roomCount = Object.keys(story.rooms).length;
const clueCount = Object.keys(story.clues).length;
const itemCount = Object.keys(story.items).length;
const suspectCount = Object.keys(story.suspects).length;
const puzzleCount = Object.keys(story.puzzles).length;
console.log(
  `✅ story.json validation PASSED! (Rooms: ${roomCount}, Suspects: ${suspectCount}, Clues: ${clueCount}, Items: ${itemCount}, Modal Puzzles: ${puzzleCount})`,
);
