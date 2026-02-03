const express = require('express');
const app = express();

app.use(express.json());
app.use('/wallet', require('./routes/wallet.routes'));

app.listen(3000, () => {
  console.log('Wallet service running on port 3000');
});
