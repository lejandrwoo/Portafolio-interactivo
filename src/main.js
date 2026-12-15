import './styles.css';
import { buildPortfolio } from './simulation/parameters.js';
import { createSimulation } from './simulation/createSimulation.js';
import { createLabPanel } from './ui/labPanel.js';

const app = document.getElementById('app');
const stage = document.createElement('main');
stage.className = 'stage';
app.append(stage);

const portfolio = buildPortfolio();

if (!portfolio.items.length) {
  stage.innerHTML = `
    <div class="empty">
      <h2>No se encontraron archivos multimedia</h2>
      <p>Asegúrate de tener tus imágenes y videos dentro de la carpeta <code>/multimedia</code> y recarga la página.</p>
    </div>`;
} else {
  const sim = createSimulation({ stage, portfolio });
  createLabPanel({ root: app, sim, totalCount: portfolio.items.length });
}
