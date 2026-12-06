import { gateway } from '../_lib/gateway.js';
export function onRequest(context){return gateway(context.request,context.env,context.clientIp)}
