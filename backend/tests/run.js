import mongoose from 'mongoose';
import dotenv from 'dotenv';

// Load testing environment
dotenv.config();
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/mafiaverse_test';
process.env.JWT_SECRET = 'mafiaverse_test_jwt_secret_key_123456';
process.env.NODE_ENV = 'test';

const runTests = async () => {
  console.log('🧪 Starting MafiaVerse Backend Test Suite...');
  
  try {
    // 1. Establish connection to test database
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to Test Database.');

    // 2. Clear test database
    const collections = mongoose.connection.collections;
    for (const key in collections) {
      await collections[key].deleteMany({});
    }
    console.log('🧹 Cleaned test collections.');

    // 3. Import and run test files
    await import('./auth.test.js');
    await import('./game.test.js');
    
  } catch (error) {
    console.error('❌ Test runner failed to start:', error);
    process.exit(1);
  }
};

runTests();
