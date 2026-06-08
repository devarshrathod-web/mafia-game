import test from 'node:test';
import assert from 'node:assert';
import mongoose from 'mongoose';
import User from '../src/models/User.js';
import { registerUser, loginUser } from '../src/controllers/authController.js';

// Helper mock response builder
const mockResponse = () => {
  const res = {};
  res.statusCode = 200;
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (data) => {
    res.jsonData = data;
    return res;
  };
  return res;
};

test('User Model - Rank calculation based on gamesPlayed & winRate', async () => {
  const user = new User({
    username: 'testranker',
    email: 'ranker@test.com',
    password: 'password123'
  });

  // Default should be Bronze
  await user.save();
  assert.strictEqual(user.rank, 'Bronze');

  // Gold Rank: >= 10 games, >= 45% winRate
  user.gamesPlayed = 12;
  user.wins = 6; // 50%
  await user.save();
  assert.strictEqual(user.rank, 'Gold');

  // Legend Rank: >= 50 games, >= 60% winRate
  user.gamesPlayed = 55;
  user.wins = 40; // 72%
  await user.save();
  assert.strictEqual(user.rank, 'Legend');
});

test('Auth Controller - User Registration Validation', async (t) => {
  
  await t.test('Should fail if password is weak (no digits)', async () => {
    const req = {
      body: {
        username: 'nodigits',
        email: 'nodigits@test.com',
        password: 'password' // weak
      }
    };
    const res = mockResponse();
    
    await registerUser(req, res);
    assert.strictEqual(res.statusCode, 400);
    assert.match(res.jsonData.message, /Password must be/);
  });

  await t.test('Should register successfully with valid credentials', async () => {
    const req = {
      body: {
        username: 'validuser',
        email: 'valid@test.com',
        password: 'strongPassword1'
      }
    };
    const res = mockResponse();
    
    await registerUser(req, res);
    assert.strictEqual(res.statusCode, 201);
    assert.strictEqual(res.jsonData.username, 'validuser');
    assert.ok(res.jsonData.token);
  });

  await t.test('Should block duplicate username registration', async () => {
    const req = {
      body: {
        username: 'validuser', // duplicate
        email: 'another@test.com',
        password: 'strongPassword1'
      }
    };
    const res = mockResponse();
    
    await registerUser(req, res);
    assert.strictEqual(res.statusCode, 400);
    assert.strictEqual(res.jsonData.message, 'Username is already taken');
  });
});

test('Auth Controller - User Login', async (t) => {
  await t.test('Should authenticate valid registered user', async () => {
    const req = {
      body: {
        usernameOrEmail: 'validuser',
        password: 'strongPassword1'
      }
    };
    const res = mockResponse();
    
    await loginUser(req, res);
    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.jsonData.username, 'validuser');
    assert.ok(res.jsonData.token);
  });

  await t.test('Should reject invalid passwords', async () => {
    const req = {
      body: {
        usernameOrEmail: 'validuser',
        password: 'wrongpassword'
      }
    };
    const res = mockResponse();
    
    await loginUser(req, res);
    assert.strictEqual(res.statusCode, 401);
    assert.strictEqual(res.jsonData.message, 'Invalid credentials');
  });
});
