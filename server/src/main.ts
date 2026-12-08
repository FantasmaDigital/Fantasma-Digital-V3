/** Arranque como proceso propio (desarrollo o un servidor Node). */
import 'dotenv/config';
import { compose } from './compose.js';

const { app, port } = compose(process.env);

app.listen(port, () => console.log(`API escuchando en el puerto ${port}`));
