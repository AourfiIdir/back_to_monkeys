/**
 * Musée 2046 exhibits: what exhibit objects, lab doors and room plans do. Registered through
 * the public registry like every narrative hook (the narrative team can override one object
 * by registering a handler for its id). Texts: shared/content/exhibits.json.
 */
import { onInteract } from './registry';

let installed = false;

export function installExhibitHandlers(): void {
  if (installed) return;
  installed = true;

  // Every exhibit object: its panel, with the item the object shows (an organ, an animal…)
  onInteract('exhibit', (item, ctx) => {
    const id = item.prop.props.exhibit;
    if (id === undefined) return false;
    ctx.openExhibit(String(id), item.prop.props.item !== undefined ? String(item.prop.props.item) : undefined);
    return true;
  });

  // Lab doors: the zone's main text and what there is to see inside
  onInteract('info', (item, ctx) => {
    const zone = item.prop.props.zone;
    if (zone === undefined) return false;
    ctx.openZone(String(zone));
    return true;
  });

  // Room plan lecterns
  onInteract('plan', (item, ctx) => {
    ctx.openPlan(item.prop.props.room !== undefined ? String(item.prop.props.room) : undefined);
    return true;
  });
}
