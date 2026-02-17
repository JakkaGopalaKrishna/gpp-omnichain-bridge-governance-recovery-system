const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Initialize the database
const dbPath = process.env.DB_PATH || './data/bridge_state.sqlite';
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
  // Create table to track processed nonces from both chains
  db.run(`
    CREATE TABLE IF NOT EXISTS processed_nonces (
      nonce TEXT PRIMARY KEY,
      source_chain_id INTEGER,
      target_tx_hash TEXT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
});

module.exports = {
  isNonceProcessed: (nonce) => {
    return new Promise((resolve, reject) => {
      db.get("SELECT 1 FROM processed_nonces WHERE nonce = ?", [nonce], (err, row) => {
        if (err) reject(err);
        resolve(!!row);
      });
    });
  },
  markNonceProcessed: (nonce, chainId, txHash) => {
    return new Promise((resolve, reject) => {
      db.run(
        "INSERT INTO processed_nonces (nonce, source_chain_id, target_tx_hash) VALUES (?, ?, ?)",
        [nonce, chainId, txHash],
        (err) => {
          if (err) reject(err);
          resolve();
        }
      );
    });
  }
};