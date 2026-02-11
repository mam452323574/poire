// Simulation Script for Dual User Flow
const mongoose = require('mongoose');
const { x25519, ed25519 } = require('@noble/curves/ed25519.js');
const { sha256 } = require('@noble/hashes/sha2.js');
const { hkdf } = require('@noble/hashes/hkdf.js');
const { gcm } = require('@noble/ciphers/aes.js');
const { randomBytes } = require('@noble/hashes/utils.js');

// Mock Browser Utils
const toBase64 = (arr) => Buffer.from(arr).toString('base64');
const fromBase64 = (str) => new Uint8Array(Buffer.from(str, 'base64'));

// Connect DB
require('dotenv').config();
const connectDB = require('./src/config/db');
const User = require('./src/models/User');
const UserKeyBundle = require('./src/models/UserKeyBundle');
const EncryptedMessage = require('./src/models/EncryptedMessage');
const Notification = require('./src/models/Notification');

async function runTest() {
    await connectDB();
    console.log('DB Connected');

    // 1. Create/Find Users
    const createUser = async (username) => {
        let user = await User.findOne({ username });
        if (!user) {
            user = new User({ username, email: `${username}@test.com`, password: 'password' });
            await user.save();
        }
        return user;
    };

    const alice = await createUser('Alice_Test');
    const bob = await createUser('Bob_Test');
    console.log('Users:', alice.username, bob.username);

    // 2. Generate Keys
    const genKeys = () => {
        const idPriv = ed25519.utils.randomSecretKey();
        const idPub = ed25519.getPublicKey(idPriv);
        const prePriv = x25519.utils.randomSecretKey();
        const prePub = x25519.getPublicKey(prePriv);
        const sig = ed25519.sign(prePub, idPriv);
        return { idPriv, idPub, prePriv, prePub, sig };
    };

    const aliceKeys = genKeys();
    const bobKeys = genKeys();

    // 3. Upload Keys (Mocking Controller Logic)
    const upload = async (user, keys) => {
        const bundle = {
            user: user._id,
            identity_public_key: toBase64(keys.idPub),
            signed_prekey: toBase64(keys.prePub),
            signed_prekey_signature: toBase64(keys.sig),
            encrypted_private_key: {
                ciphertext: 'mock_blob', // We don't need real wrapping for this test
                iv: 'mock_iv',
                salt: 'mock_salt',
                kdf: { algorithm: 'argon2id' }
            }
        };
        await UserKeyBundle.findOneAndUpdate({ user: user._id }, bundle, { upsert: true });
    };

    await upload(alice, aliceKeys);
    await upload(bob, bobKeys);
    console.log('Keys Uploaded');

    // 4. Alice sends to Bob (Mock Client Encryption)
    const plaintext = "Hello Bob!";
    // Bob's Bundle
    const bobBundle = await UserKeyBundle.findOne({ user: bob._id });

    // Verify Signature
    const bobIdKey = fromBase64(bobBundle.identity_public_key);
    const bobPreKey = fromBase64(bobBundle.signed_prekey);
    const bobSig = fromBase64(bobBundle.signed_prekey_signature);

    if (!ed25519.verify(bobSig, bobPreKey, bobIdKey)) throw new Error('Bob Sig Invalid');

    // Encrypt
    const ephPriv = x25519.utils.randomSecretKey();
    const ephPub = x25519.getPublicKey(ephPriv);
    const shared = x25519.getSharedSecret(ephPriv, bobPreKey);
    const msgKey = hkdf(sha256, shared, new Uint8Array(0), new TextEncoder().encode('message-key'), 32);
    const iv = randomBytes(12);
    const ciphertext = gcm(msgKey, iv).encrypt(new TextEncoder().encode(plaintext));

    // Save Message
    const msg = new EncryptedMessage({
        sender: alice._id,
        recipient: bob._id,
        conversationId: [alice._id, bob._id].sort().join('_'),
        ciphertext: toBase64(ciphertext),
        iv: toBase64(iv),
        sender_ephemeral_key: toBase64(ephPub)
    });
    await msg.save();
    console.log('Message Sent');

    // 5. Bob Receives
    const storedMsg = await EncryptedMessage.findOne({ _id: msg._id });

    // Decrypt
    const senderEph = fromBase64(storedMsg.sender_ephemeral_key);
    const sharedRec = x25519.getSharedSecret(bobKeys.prePriv, senderEph);
    // Note: In real app, we check if hkdf matches. Here we just replicate.
    const msgKeyRec = hkdf(sha256, sharedRec, new Uint8Array(0), new TextEncoder().encode('message-key'), 32);
    const plainBytes = gcm(msgKeyRec, fromBase64(storedMsg.iv)).decrypt(fromBase64(storedMsg.ciphertext));
    const decrypted = new TextDecoder().decode(plainBytes);

    console.log('Decrypted:', decrypted);

    if (decrypted === plaintext) {
        console.log('SUCCESS: E2E Flow verified');
    } else {
        console.error('FAILURE: Decryption mismatch');
    }

    mongoose.connection.close();
}

runTest().catch(console.error);
