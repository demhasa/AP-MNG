import app from './app.js';
import { generateObligationsForMonth } from './utils/obligations.js';
import { todayUTC } from './utils/dates.js';

const port = process.env.PORT || 3001;

// Make sure the obligations of the current month exist when the server starts.
// It is safe to run every time because duplicates are skipped.
const today = todayUTC();
generateObligationsForMonth(today.getUTCFullYear(), today.getUTCMonth() + 1)
  .then((r) => console.log(`Detyrimet e muajit: ${r.created} të reja.`))
  .catch((err) => console.error('Gabim gjatë gjenerimit të detyrimeve:', err.message));

app.listen(port, () => {
  console.log(`Serveri po punon në http://localhost:${port}`);
});
