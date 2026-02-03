const { pool } = require('../db');

async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN ISOLATION LEVEL SERIALIZABLE');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}

async function transfer({ fromWallet, toWallet, amount, referenceId }) {
  return withTransaction(async (client) => {
    const wallets = [fromWallet, toWallet].sort();
    await client.query(
      `SELECT id FROM wallets WHERE id = ANY($1) FOR UPDATE`,
      [wallets]
    );

    const balanceRes = await client.query(
      `SELECT COALESCE(SUM(
        CASE WHEN entry_type IN ('CREDIT', 'MINT') THEN amount ELSE -amount END
      ),0) AS balance FROM ledger_entries WHERE wallet_id=$1`,
      [fromWallet]
    );

    if (balanceRes.rows[0].balance < amount) {
      throw new Error('Insufficient balance');
    }

    await client.query(
      `INSERT INTO ledger_entries (wallet_id, amount, entry_type, reference_id)
       VALUES ($1,$3,'DEBIT',$4),($2,$3,'CREDIT',$4)`,
      [fromWallet, toWallet, amount, referenceId]
    );
  });
}

async function mint({ walletId, amount, referenceId }) {
  return withTransaction(async (client) => {
    await client.query(
      `SELECT id FROM wallets WHERE id=$1 FOR UPDATE`,
      [walletId]
    );

    await client.query(
      `INSERT INTO ledger_entries (wallet_id, amount, entry_type, reference_id)
       VALUES ($1, $2, 'MINT', $3)`,
      [walletId, amount, referenceId]
    );
  });
}

module.exports = { transfer, mint };
