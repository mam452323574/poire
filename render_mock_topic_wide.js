const ejs = require('ejs');
const fs = require('fs');
const path = require('path');

const viewsDir = path.join(__dirname, 'src/views');
const outFile = path.join(__dirname, 'src/public/mock_topic_wide.html');

const data = {
    topic: {
        _id: '123',
        title: 'Wide Topic Test',
        isPinned: false,
        isLocked: false
    },
    user: {
        _id: 'user1',
        username: 'TestUser',
        role: 'user',
        banExpires: null,
        clans: []
    },
    posts: [],
    clans: [], // for sidebar
    mode: 'reply', // for editor
    myClans: [],
    otherClans: [],
    reqUser: { username: 'TestUser', role: 'user' },
    unreadCount: 0
};

ejs.renderFile(path.join(viewsDir, 'forum/topic.ejs'), data, {
    views: [viewsDir],
    filename: path.join(viewsDir, 'forum/topic.ejs')
}, (err, str) => {
    if (err) {
        console.error('Error rendering EJS:', err);
        process.exit(1);
    } else {
        // Fix paths for local static serving
        let fixedStr = str
            .replace(/href="\/css\//g, 'href="./css/')
            .replace(/src="\/js\//g, 'src="./js/')
            .replace(/src="\/socket.io\/socket.io.js"/g, 'src="#"')
            .replace(/href="\/favicon.ico"/g, 'href="#"');

        fs.writeFileSync(outFile, fixedStr);
        console.log('Generated ' + outFile);
    }
});
