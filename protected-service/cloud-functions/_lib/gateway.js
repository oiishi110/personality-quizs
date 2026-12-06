import { createGateway } from './access.js';
import catalog from './catalog.generated.js';
export const gateway=createGateway(catalog);
