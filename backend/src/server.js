import { taoApp } from './app.js';
import { moCsdl } from './db.js';

const PORT = Number(process.env.PORT ?? 4000);
const app = taoApp(moCsdl());
app.listen(PORT, () => console.log(`Backend chạy tại http://localhost:${PORT}`));
