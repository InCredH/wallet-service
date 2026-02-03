const express = require('express');
const router = express.Router();
const db = require('../db');
const { transfer, mint } = require('../services/wallet.service');
const idempotency = require('../middleware/idempotency');

router.get('/balance/:walletId', async (req, res) => {
  const { walletId } = req.params;
  const result = await db.query(
    `SELECT COALESCE(SUM(
      CASE
        WHEN entry_type IN ('CREDIT', 'MINT') THEN amount
        ELSE -amount
      END
    ),0) AS balance FROM ledger_entries WHERE wallet_id=$1`,
    [walletId]
  );
  res.json({ balance: result.rows[0].balance });
});

router.post('/topup', idempotency, async (req, res) => {
  const { userWalletId, amount } = req.body;

  await mint({
    walletId: userWalletId,
    amount,
    referenceId: res.locals.idempotencyKey
  });

  const response = { status: 'SUCCESS' };
  await db.query(
    'INSERT INTO idempotency_keys (key, response) VALUES ($1,$2)',
    [res.locals.idempotencyKey, response]
  );

  res.json(response);
});

router.post('/spend', idempotency, async (req, res) => {
  const { userWalletId, systemWalletId, amount } = req.body;

  await transfer({
    fromWallet: userWalletId,
    toWallet: systemWalletId,
    amount,
    referenceId: res.locals.idempotencyKey
  });

  const response = { status: 'SUCCESS' };
  await db.query(
    'INSERT INTO idempotency_keys (key, response) VALUES ($1,$2)',
    [res.locals.idempotencyKey, response]
  );

  res.json(response);
});

module.exports = router;
