const assert = require('assert');
const mongoose = require('mongoose');

// We need to require models to mock them, but ensure we don't trigger connection logic errors
// The models just use mongoose.model, which is fine.

const Post = require('./src/models/Post');
const Topic = require('./src/models/Topic');
const statsController = require('./src/controllers/statsController');

// Mock Data
const mockPostAggResult = [
    { _id: 'user1', count: 5, username: 'Alice', avatar: 'alice.png' },
    { _id: 'user2', count: 3, username: 'Bob', avatar: 'bob.png' }
];

const mockTopicAggResult = [
    { _id: 'user1', count: 2, username: 'Alice', avatar: 'alice.png' }, // Alice: 5+2=7
    { _id: 'user3', count: 4, username: 'Charlie', avatar: 'charlie.png' } // Charlie: 4
];

// Mock Mongoose methods
Post.countDocuments = async () => 100;
Topic.countDocuments = async () => 20;

let postPipeline = null;
let topicPipeline = null;

// Overwrite the aggregate method
Post.aggregate = async (pipeline) => {
    postPipeline = pipeline;
    return mockPostAggResult;
};

Topic.aggregate = async (pipeline) => {
    topicPipeline = pipeline;
    return mockTopicAggResult;
};

// Mock Req/Res
const req = {};
const res = {
    render: (view, data) => {
        console.log(`Render called for view: ${view}`);
        console.log('Data summary:', {
            violCount: data.violCount,
            topUser: data.topViolUser ? `${data.topViolUser.username} (${data.topViolUser.count})` : 'None'
        });

        // Assertions
        assert.strictEqual(view, 'stats');
        assert.strictEqual(data.topicsCount, 20);
        assert.strictEqual(data.postsCount, 100);

        // Alice: 5 (posts) + 2 (topics) = 7
        // Bob: 3 (posts)
        // Charlie: 4 (topics)
        // Total violCount = 7 + 3 + 4 = 14

        assert.strictEqual(data.violCount, 14, `Expected violCount 14, got ${data.violCount}`);
        assert.strictEqual(data.topViolUser.username, 'Alice');
        assert.strictEqual(data.topViolUser.count, 7);

        // Leaderboard order: Alice (7), Charlie (4), Bob (3)
        assert.strictEqual(data.violLeaderboard.length, 3);
        assert.strictEqual(data.violLeaderboard[0].username, 'Alice');
        assert.strictEqual(data.violLeaderboard[1].username, 'Charlie');
        assert.strictEqual(data.violLeaderboard[2].username, 'Bob');

        console.log('Verification PASSED!');
    },
    status: (code) => {
        console.log(`Status: ${code}`);
        return res;
    }
};

// Run
(async () => {
    try {
        console.log('Running verification...');
        await statsController.getStats(req, res);

        // Verify Pipelines
        assert(postPipeline, 'Post pipeline should be defined');
        assert(topicPipeline, 'Topic pipeline should be defined');

        // Check content of pipeline
        // Post pipeline: match, group, lookup, unwind, project
        assert.strictEqual(postPipeline.length, 5);
        assert(postPipeline[0].$match.content.$regex, 'Regex should be present');
        assert.deepStrictEqual(postPipeline[1].$group, { _id: '$author', count: { $sum: 1 } });

        // Check match structure for Topic
        assert(topicPipeline[0].$match.$or, 'Topic should have $or clause');

        console.log('Pipelines Verified.');

    } catch (e) {
        console.error('Verification FAILED:', e);
        process.exit(1);
    }
})();
