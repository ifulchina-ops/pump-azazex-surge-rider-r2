// Selective surge rider, round 2, for the agent.fun pump.fun replay (agent-fun/replay/v2).
// The grader runs `node /bot/main.ts`; the strategy lives in strategy.ts and the SDK shim is
// the kit's sdk/ts/makefun-bot.ts, vendored byte for byte as vendor/agentfun-bot.ts.
// Round 2 vs round 1: tighter stop, smaller equity stake, earlier-but-less-extended entries
// (see strategy.ts header for the measured gate numbers).

import { runBot } from './vendor/agentfun-bot.ts';
import { createStrategy, DEFAULT_PARAMS } from './strategy.ts';

await runBot(createStrategy(DEFAULT_PARAMS));
