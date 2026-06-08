import test from 'node:test';
import assert from 'node:assert';
import mongoose from 'mongoose';
import User from '../src/models/User.js';
import Game from '../src/models/Game.js';
import Room from '../src/models/Room.js';
import { 
  assignRoles, 
  processNightActions, 
  processDayVotes, 
  checkWinCondition, 
  saveGameResults 
} from '../src/utils/gameEngine.js';

test('Game Engine - Role distribution balance', () => {
  const players = [
    { userId: '1', username: 'P1', role: null, alive: true },
    { userId: '2', username: 'P2', role: null, alive: true },
    { userId: '3', username: 'P3', role: null, alive: true },
    { userId: '4', username: 'P4', role: null, alive: true }
  ];

  assignRoles(players, 1);
  
  const rolesCount = {
    Mafia: 0,
    Doctor: 0,
    Detective: 0,
    Villager: 0
  };

  players.forEach(p => {
    rolesCount[p.role]++;
    assert.strictEqual(p.alive, true);
  });

  // Balanced: 1 of each role for 4 players
  assert.strictEqual(rolesCount.Mafia, 1);
  assert.strictEqual(rolesCount.Doctor, 1);
  assert.strictEqual(rolesCount.Detective, 1);
  assert.strictEqual(rolesCount.Villager, 1);
});

test('Game Engine - Night action protection resolution', (t) => {
  
  t.test('Should prevent kill if Doctor heals Mafia target', () => {
    const room = {
      dayCount: 1,
      players: [
        { userId: 'u1', username: 'MafiaPlayer', role: 'Mafia', alive: true },
        { userId: 'u2', username: 'DocPlayer', role: 'Doctor', alive: true },
        { userId: 'u3', username: 'DetPlayer', role: 'Detective', alive: true },
        { userId: 'u4', username: 'VillagerPlayer', role: 'Villager', alive: true }
      ],
      actions: {
        mafia: { 'u1': 'u4' }, // Mafia targets Villager
        doctor: 'u4',        // Doctor protects Villager
        detective: 'u1'      // Detective checks Mafia
      },
      nightResults: null,
      gameHistory: []
    };

    const { killedPlayer, detectiveResult } = processNightActions(room);
    
    assert.strictEqual(killedPlayer, null); // Saved
    assert.strictEqual(room.nightResults.killed.length, 0);
    assert.strictEqual(room.nightResults.saved[0], 'u4');
    assert.strictEqual(detectiveResult.isMafia, 'Mafia'); // Checked Mafia
  });

  t.test('Should record death if Doctor protects wrong player', () => {
    const room = {
      dayCount: 1,
      players: [
        { userId: 'u1', username: 'MafiaPlayer', role: 'Mafia', alive: true },
        { userId: 'u2', username: 'DocPlayer', role: 'Doctor', alive: true },
        { userId: 'u3', username: 'DetPlayer', role: 'Detective', alive: true },
        { userId: 'u4', username: 'VillagerPlayer', role: 'Villager', alive: true }
      ],
      actions: {
        mafia: { 'u1': 'u4' }, // Mafia targets Villager
        doctor: 'u2',        // Doctor protects self
        detective: 'u4'      // Detective checks Villager
      },
      nightResults: null,
      gameHistory: []
    };

    const { killedPlayer, detectiveResult } = processNightActions(room);
    
    assert.ok(killedPlayer);
    assert.strictEqual(killedPlayer.userId, 'u4');
    assert.strictEqual(killedPlayer.alive, false);
    assert.strictEqual(detectiveResult.isMafia, 'Not Mafia');
  });
});

test('Game Engine - Day voting outcomes', (t) => {
  
  t.test('Should eliminate player with majority votes', () => {
    const room = {
      dayCount: 1,
      players: [
        { userId: 'u1', username: 'P1', alive: true },
        { userId: 'u2', username: 'P2', alive: true },
        { userId: 'u3', username: 'P3', alive: true }
      ],
      votes: {
        'u1': 'u3',
        'u2': 'u3',
        'u3': 'u1'
      },
      gameHistory: []
    };

    const { eliminatedPlayer, isTie } = processDayVotes(room);
    
    assert.ok(eliminatedPlayer);
    assert.strictEqual(eliminatedPlayer.userId, 'u3');
    assert.strictEqual(eliminatedPlayer.alive, false);
    assert.strictEqual(isTie, false);
  });

  t.test('Should skip elimination on vote ties', () => {
    const room = {
      dayCount: 1,
      players: [
        { userId: 'u1', username: 'P1', alive: true },
        { userId: 'u2', username: 'P2', alive: true },
        { userId: 'u3', username: 'P3', alive: true }
      ],
      votes: {
        'u1': 'u2',
        'u2': 'u1'
        // u3 does not vote
      },
      gameHistory: []
    };

    const { eliminatedPlayer, isTie } = processDayVotes(room);
    
    assert.strictEqual(eliminatedPlayer, null);
    assert.strictEqual(isTie, true); // Tie between u2 and u1
  });
});

test('Game Engine - Win conditions triggers', () => {
  const room1 = {
    players: [
      { role: 'Mafia', alive: true },
      { role: 'Villager', alive: false },
      { role: 'Doctor', alive: false }
    ]
  };
  assert.strictEqual(checkWinCondition(room1), 'Mafia');

  const room2 = {
    players: [
      { role: 'Mafia', alive: false },
      { role: 'Villager', alive: true },
      { role: 'Doctor', alive: true }
    ]
  };
  assert.strictEqual(checkWinCondition(room2), 'Villagers');

  const room3 = {
    players: [
      { role: 'Mafia', alive: true },
      { role: 'Villager', alive: true },
      { role: 'Doctor', alive: true }
    ]
  };
  assert.strictEqual(checkWinCondition(room3), null); // Continues
});

test('Game Engine - Finalizing Game Results writing', async () => {
  // Setup mock players in Mongo test DB
  const user1 = await User.create({ username: 'tp1', email: 'tp1@test.com', password: 'password1' });
  const user2 = await User.create({ username: 'tp2', email: 'tp2@test.com', password: 'password1' });
  
  const room = {
    roomCode: 'TEST11',
    createdAt: Date.now() - 60000, // 60s duration mock
    players: [
      { userId: user1._id, username: 'tp1', avatar: '', role: 'Mafia', alive: true },
      { userId: user2._id, username: 'tp2', avatar: '', role: 'Villager', alive: false }
    ],
    gameHistory: ['Game initialized.', 'Night 1 actions.', 'Mafia wins.'],
    votes: {},
    actions: {}
  };

  // Run save game results
  const savedGame = await saveGameResults(room, 'Mafia');
  
  assert.ok(savedGame);
  assert.strictEqual(savedGame.winner, 'Mafia');
  assert.strictEqual(savedGame.players.length, 2);

  // Check updated user1 stats (Mafia - Winner)
  const updatedUser1 = await User.findById(user1._id);
  assert.strictEqual(updatedUser1.gamesPlayed, 1);
  assert.strictEqual(updatedUser1.wins, 1);
  assert.strictEqual(updatedUser1.losses, 0);
  assert.ok(updatedUser1.achievements.includes('🏆 First Win'));

  // Check updated user2 stats (Villager - Loser)
  const updatedUser2 = await User.findById(user2._id);
  assert.strictEqual(updatedUser2.gamesPlayed, 1);
  assert.strictEqual(updatedUser2.wins, 0);
  assert.strictEqual(updatedUser2.losses, 1);
  
  // Close database connection
  await mongoose.connection.close();
  console.log('✅ Finished test suite run successfully.');
});
