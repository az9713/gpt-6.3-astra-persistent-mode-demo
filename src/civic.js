// Buildings with a recognizable entrance, massing and structural rhythm.
// The route contracts setbacks and individual plots to fit the street model.
import { T, CivicKit } from './archCivicKit.js';
import { library, court } from './archCulture.js';
import { boc, hsbc } from './archBanks.js';
import { pacific } from './archPacific.js';
import { tree } from './plants.js';

const designers={library,court,boc,hsbc,pacific};

export function civic(ctx) {
  const site=new T.Group();
  for(const {side,feature} of ctx.special) {
    const build=designers[feature];
    if(!build)continue;
    const building=new CivicKit(ctx,side);
    building.name=feature;
    build(building,tree);
    site.add(building);
  }
  return site.children.length?site:null;
}
