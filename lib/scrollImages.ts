'use client';

import { useEffect, useLayoutEffect, useState } from 'react';

// Layout effect on the client, plain effect on the server, so the
// pick runs before first paint without a server render warning.
const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

const u = (id: string) =>
  `https://images.unsplash.com/${id}?w=1600&q=80&auto=format&fit=crop`;

/*
 * Image pools, one pick per day.
 * The server renders the first image in each pool, so server and client
 * match on first paint. On client mount, the pick for today is chosen
 * in a layout effect, after hydration but before first paint, so the
 * server image never visibly flashes and swaps. The pick is the day
 * count since the epoch, so it is the same on every refresh all day
 * and only changes the next day. It used to be random on every
 * refresh, so the cards showed a different photo each time the page
 * loaded.
 */
export type CameraPair = {
  exterior: string;
  interior: string;
  exteriorAlt: string;
  interiorAlt: string;
};

export const cameraPairs: CameraPair[] = [
  {
    exterior: u('photo-1600596542815-ffad4c1539a9'),
    interior: u('photo-1600607687939-ce8a6c25118c'),
    exteriorAlt: 'Modern house exterior, wide view',
    interiorAlt: 'Bright modern living room interior',
  },
  {
    exterior: u('photo-1512917774080-9991f1c4c750'),
    interior: u('photo-1600210492486-724fe5c67fb0'),
    exteriorAlt: 'Luxury modern house exterior with garden',
    interiorAlt: 'Modern living room with large windows',
  },
  {
    exterior: u('photo-1600585154340-be6161a56a0c'),
    interior: u('photo-1600566753086-00f18fb6b3ea'),
    exteriorAlt: 'Finished modern house exterior',
    interiorAlt: 'Warm modern living room interior',
  },
  {
    exterior: u('photo-1580587771525-78b9dba3b914'),
    interior: u('photo-1493809842364-78817add7ffb'),
    exteriorAlt: 'White painted house exterior',
    interiorAlt: 'Light living room interior',
  },
];

/*
 * Plain wall textures for WindowReveal, not house exteriors.
 * Four options, one pick per day by useRefreshPick.
 * 1 mosaic tiles, 2 white brick, 3 dark brick, 4 grey concrete
 * blocks. These are William's own uploads, stored as files in
 * public/walls and used exactly as he sent them, so they ship
 * with the site and never depend on a remote host. No tint on
 * any of them. They replace the earlier five remote walls
 * (brown brick, rough purple, warm beige plaster, soft sage
 * green, wooden wall), which are no longer used anywhere.
 */
export type WindowWall = { src: string; label: string; tint?: string };

export const windowWalls: WindowWall[] = [
  {
    src: '/walls/mosaic-tiles.png',
    label: 'Mosaic tiles',
  },
  {
    src: '/walls/white-brick.png',
    label: 'White brick',
  },
  {
    src: '/walls/dark-brick.png',
    label: 'Dark brick',
  },
  {
    src: '/walls/concrete-blocks.png',
    label: 'Concrete blocks',
  },
];

export const windowInteriors: string[] = [
  u('photo-1600607687939-ce8a6c25118c'),
  u('photo-1502672260266-1c1ef2d93688'),
  u('photo-1522708323590-d24dbb6b0267'),
  u('photo-1493809842364-78817add7ffb'),
];

export const glassDoorInteriors: string[] = [
  u('photo-1600210492486-724fe5c67fb0'),
  u('photo-1600566753086-00f18fb6b3ea'),
  u('photo-1493809842364-78817add7ffb'),
  u('photo-1600607687939-ce8a6c25118c'),
];

export const blueprintFinals: string[] = [
  u('photo-1600585154340-be6161a56a0c'),
  u('photo-1600596542815-ffad4c1539a9'),
  u('photo-1512917774080-9991f1c4c750'),
  u('photo-1564013799919-ab600027ffc6'),
];

export function useRefreshPick<T>(pool: readonly T[]): T {
  const [pick, setPick] = useState<T>(pool[0]);
  useIsomorphicLayoutEffect(() => {
    if (pool.length > 1) {
      // One pick per day, not per refresh: the day count since the
      // epoch, so the same photo shows all day and changes tomorrow.
      setPick(pool[Math.floor(Date.now() / 86400000) % pool.length]);
    }
  }, [pool]);
  return pick;
}
