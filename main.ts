// Entry point for the Azazex round-two surge rider: hand the default
// strategy to the vendored replay shim and let it drive the wire.
// All trading logic lives in strategy.ts; this file only wires it up.
import { runBot } from './vendor/agentfun-bot.ts';
import { createStrategy, DEFAULT_PARAMS } from './strategy.ts';

await runBot(createStrategy(DEFAULT_PARAMS));
