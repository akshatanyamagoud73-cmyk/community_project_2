require('dotenv').config();
const readline = require('readline');
const bcrypt = require('bcrypt');
const db = require('../config/database');

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = (question) => new Promise((resolve) => rl.question(question, resolve));
const askPassword = () => new Promise((resolve, reject) => {
  const input = process.stdin;
  if (!input.isTTY || typeof input.setRawMode !== 'function') return reject(new Error('Run this command in an interactive VS Code terminal so the password can be entered safely.'));
  process.stdout.write('Password (at least 12 characters): ');
  rl.close();
  input.setRawMode(true);
  input.resume();
  let answer = '';
  const onData = (chunk) => {
    for (const character of chunk.toString('utf8')) {
      if (character === '\r' || character === '\n') {
        input.removeListener('data', onData);
        input.setRawMode(false);
        input.pause();
        process.stdout.write('\n');
        resolve(answer);
      } else if (character === '\u0003') {
        input.removeListener('data', onData);
        input.setRawMode(false);
        input.pause();
        process.stdout.write('\n');
        reject(new Error('Password entry cancelled.'));
      } else if (character === '\u007f' || character === '\b') {
        if (answer.length) { answer = Array.from(answer).slice(0, -1).join(''); process.stdout.write('\b \b'); }
      } else if (character >= ' ') {
        answer += character;
        process.stdout.write('*');
      }
    }
  };
  input.on('data', onData);
});

(async () => {
  try {
    console.log('Create a municipal administrator account. Password input will not be echoed.');
    const name = (await ask('Full name: ')).trim();
    const email = (await ask('Email: ')).trim().toLowerCase();
    const phone = (await ask('Phone: ')).trim();
    const password = await askPassword();
    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || phone.length < 7 || password.length < 12 || password.length > 72) {
      throw new Error('Use a valid name, email, phone number, and password between 12 and 72 characters.');
    }
    const hash = await bcrypt.hash(password, 12);
    db.prepare("INSERT INTO users (name, email, phone, password, role) VALUES (?, ?, ?, ?, 'admin')").run(name, email, phone, hash);
    console.log(`Administrator account created for ${email}.`);
  } catch (error) {
    console.error(error.code === 'SQLITE_CONSTRAINT_UNIQUE' ? 'That email is already registered.' : error.message);
    process.exitCode = 1;
  } finally { rl.close(); db.close(); }
})();
