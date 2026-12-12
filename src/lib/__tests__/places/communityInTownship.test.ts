/// <reference types="node" />
import { test } from 'node:test';

// Fix community-in-township: a walk in Lake Hiawatha, NJ, was placed and titled "Parsippany-Troy Hills".
// Lake Hiawatha is a community (a census-designated place, mapped as a village) with no border of its own,
// inside the township's border, so the township's border decided every piece and the village's label never counted.

test.todo('fix community-in-township 1: a walk along North Beverwyck Road is titled Lake Hiawatha, filed under Parsippany-Troy Hills');
test.todo('fix community-in-township 2: a settlement label with no border inside another town\'s border is a community of that town, not a town');
test.todo('fix community-in-township 3: a village with its own border, or outside every border, or in a tile not read, stays a town');
test.todo('fix community-in-township 4: a community counts only inside the border that decided the piece\'s town');
test.todo('fix community-in-township 5: AREA_RULES is 6, so every walk is placed again');
